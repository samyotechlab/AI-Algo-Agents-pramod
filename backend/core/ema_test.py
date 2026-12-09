"""EMA 9 test strategy (STRATEGY=ema9): a simple, frequent signal for testing order flow.

Last closed 5M candle above the 9 EMA -> LONG, below -> SHORT. One position per
instrument; an opposite signal closes it and opens the other side. Always trades
the minimum lot, and only on paper or an MT5 DEMO account. Not a profitable system.
"""
from __future__ import annotations

from typing import Any, Optional

from .indicators import SPECS, session_for
from .models import LiquidityLevel, Setup
from .risk import Check

EMA_PERIOD = 9
ATR_PERIOD = 14
STOP_ATR_MULT = 1.5
MIN_STOP_PCT = 0.12  # floor for the stop distance, so quiet markets do not give a stop inside the spread
TP1_RR, TP2_RR = 2.0, 3.0


def is_demo_venue(svc: Any) -> bool:
    return svc.state.execution == "paper" or svc.mt5.account_mode() == "DEMO"


def detect(df5: Any, instrument: str, venue: str) -> Optional[Setup]:
    """Signal from the last closed candle, or None if it closed exactly on the EMA."""
    close = float(df5["close"].iloc[-1])
    ema = float(df5["close"].ewm(span=EMA_PERIOD, adjust=False).mean().iloc[-1])
    if close == ema:
        return None
    long_ = close > ema
    sign = 1 if long_ else -1
    atr = float((df5["high"] - df5["low"]).tail(ATR_PERIOD).mean())
    risk = max(STOP_ATR_MULT * atr, close * MIN_STOP_PCT / 100.0)
    digits = SPECS[instrument].digits
    t = int(df5["time"].iloc[-1])
    stop = round(close - sign * risk, digits)
    return Setup(
        # the venue is part of the id so a paper signal does not block the same candle on MT5
        signal_id=f"{instrument}-EMA9{venue[0].upper()}-{t}",
        instrument=instrument, direction="LONG" if long_ else "SHORT",
        level=LiquidityLevel(name="EMA9", price=round(ema, digits), side="low" if long_ else "high"),
        sweep_time=t, confirm_time=t, sweep_extreme=stop, extension_depth=0.0,
        extension_unit="pips" if instrument == "XAUUSD" else "pct", displacement_ratio=0.0, volume_spike=False,
        entry_price=round(close, digits), stop_loss=stop,
        take_profit_1=round(close + sign * TP1_RR * risk, digits),
        take_profit_2=round(close + sign * TP2_RR * risk, digits),
        risk_reward_ratio=TP1_RR, session=session_for(t),
    )


def open_directions(svc: Any, instrument: str) -> list[tuple[Any, str]]:
    """(position reference, direction) for this desk's open positions on an instrument."""
    if svc.state.execution == "mt5":
        return [(p.ticket, "LONG" if p.type == svc.mt5.mt5.POSITION_TYPE_BUY else "SHORT")
                for p in svc.mt5.own_positions(instrument)]
    return [(p, p.direction) for p in svc.paper.open_positions(instrument)]


def close_position(svc: Any, instrument: str, ref: Any, price: float) -> bool:
    if svc.state.execution == "mt5":
        return svc.mt5.close_position(ref, None, "EMA9 flip").ok
    svc.paper._close(ref, price, "EMA9 flip", svc.clock())
    data = ref.model_dump()
    svc.db.record_trade(data)
    svc.hub.emit("position_event", {"instrument": instrument, "type": "manual", "position": data})
    return True


def evaluate(svc: Any, setup: Setup, spread_points: float, equity: float) -> list[Check]:
    """Safety checks that still apply in test mode (session, confidence and cooldown filters do not)."""
    rules, state = svc.rules, svc.guardian_state
    limit = rules.spread_limit_xau_points if setup.instrument == "XAUUSD" else rules.spread_limit_btc_points
    dd = max(0.0, (state.day_start_equity - equity) / state.day_start_equity * 100) if state.day_start_equity > 0 else 0.0
    if svc.state.execution == "mt5":
        count = len(svc.mt5.own_positions())  # live count: the synced snapshot lags right after a flip
    else:
        count = len(svc.paper.positions)
    demo = is_demo_venue(svc)
    dup = setup.signal_id in state.processed_ids
    return [
        Check("Kill switch", not state.kill_switch, "Kill switch engaged: no new orders." if state.kill_switch else "Off"),
        Check("Demo only", demo, "Paper / DEMO account" if demo else "EMA9 test strategy never trades a real account"),
        Check("Spread", spread_points <= limit, f"{spread_points:.0f} pts (limit {limit:.0f})"),
        Check("Daily drawdown", dd < rules.daily_drawdown_kill_pct, f"{dd:.2f}% today (kill at {rules.daily_drawdown_kill_pct}%)"),
        Check("Max open trades", count < rules.max_open_trades, f"{count} open (max {rules.max_open_trades})"),
        Check("Duplicate", not dup, "Duplicate signal" if dup else "Fresh signal"),
    ]
