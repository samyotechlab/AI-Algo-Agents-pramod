"""EMA 9 test strategy through the full pipeline, with a fake MT5 terminal."""
from __future__ import annotations

import dataclasses
import time

from backend.config import settings
from backend.core.events import EventHub
from backend.core.orchestrator import Orchestrator, Services

from .conftest import FakeMT5


def _desk(tmp_path, mt5: FakeMT5, trend: dict):
    def bars(sym, tf, start, count):
        base = int(trend["end"]) - 300 * 200
        out = []
        for i in range(200):
            c = 2650.1 + trend["slope"] * (i - 199)  # last close sits at the fake quote
            out.append({"time": base + i * 300 + 7200, "open": c, "high": c + 1, "low": c - 1, "close": c, "tick_volume": 10})
        return out

    mt5.copy_rates_from_pos = bars
    cfg = dataclasses.replace(settings, strategy="ema9", db_path=str(tmp_path / "ema.db"), anthropic_api_key="",
                              mt5_login=1, mt5_password="x", mt5_server="Test-Demo", mt5_path="", mt5_server_utc_offset=2.0)
    svc = Services(cfg, EventHub(), mt5_module=mt5)
    svc.mt5.connect()
    svc.mt5.health()
    svc.state.data_source = svc.state.execution = "mt5"
    return svc, Orchestrator(svc)


def test_buys_above_ema_holds_then_flips_to_sell(tmp_path):
    mt5, trend = FakeMT5(), {"slope": 0.5, "end": time.time() - 600}
    svc, orch = _desk(tmp_path, mt5, trend)
    assert orch.run_pipeline("XAUUSD").outcome == "taken"
    assert len(mt5.positions) == 1 and mt5.positions[0].type == mt5.ORDER_TYPE_BUY and mt5.positions[0].volume == 0.01
    trend["end"] += 300
    assert orch.run_pipeline("XAUUSD").outcome != "taken"  # same direction: hold
    assert len(mt5.positions) == 1
    trend.update(slope=-0.5, end=trend["end"] + 300)
    svc.mt5._last_order_ts.clear()
    assert orch.run_pipeline("XAUUSD").outcome == "taken"
    assert len(mt5.positions) == 1 and mt5.positions[0].type == mt5.ORDER_TYPE_SELL


def test_never_trades_a_real_account(tmp_path):
    mt5 = FakeMT5(trade_mode=2)
    _, orch = _desk(tmp_path, mt5, {"slope": 0.5, "end": time.time() - 600})
    assert orch.run_pipeline("XAUUSD").outcome == "vetoed"
    assert mt5.sent == []


def test_kill_switch_blocks_orders(tmp_path):
    mt5 = FakeMT5()
    svc, orch = _desk(tmp_path, mt5, {"slope": 0.5, "end": time.time() - 600})
    svc.guardian_state.kill_switch = True
    assert orch.run_pipeline("XAUUSD").outcome == "vetoed"
    assert mt5.sent == []
