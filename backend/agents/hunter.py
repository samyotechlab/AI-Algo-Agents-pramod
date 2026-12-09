"""Hunter: rule-based sweep + displacement detection with exact trade numbers."""
from __future__ import annotations

from ..core import ema_test
from ..core.models import AgentResult, AgentStatus
from ..core.strategy import detect_latest
from .base import Agent, CycleContext


class HunterAgent(Agent):
    name = "Hunter"
    role = "Sweep Detector"

    def _run_ema(self, ctx: CycleContext) -> AgentResult:
        svc = ctx.services
        setup = ema_test.detect(ctx.frames["5M"], ctx.instrument, svc.state.execution)
        ctx.setups = [setup] if setup else []
        skip = None
        flipped = 0
        if setup is None:
            skip = "TEST EMA9: candle closed on the EMA, no signal."
        elif svc.state.execution == "mt5" and not svc.mt5.is_ready():
            skip = "TEST EMA9: MT5 is not ready. Check the MT5 status card."
        else:
            held = ema_test.open_directions(svc, ctx.instrument)
            if any(direction == setup.direction for _, direction in held):
                skip = f"TEST EMA9: already {setup.direction}, holding."
            elif held and not ema_test.is_demo_venue(svc):
                skip = "TEST EMA9: not a DEMO account, nothing touched."
            else:
                for ref, _ in held:
                    if not ema_test.close_position(svc, ctx.instrument, ref, setup.entry_price):
                        skip = "TEST EMA9: could not close the opposite position, no new order."
                        break
                    flipped += 1
        if skip:
            ctx.halted = True
            return AgentResult(agent=self.name, status=AgentStatus.SKIP, summary=skip)
        ctx.setup = setup
        side = "above" if setup.direction == "LONG" else "below"
        return AgentResult(
            agent=self.name, status=AgentStatus.OK, confidence=1.0,
            summary=(f"TEST EMA9: close {setup.entry_price} is {side} EMA {setup.level.price} -> {setup.direction}"
                     f"{' (closed the opposite trade)' if flipped else ''}."),
            data={"setup": setup.model_dump(), "candidates": 1},
        )

    def _run(self, ctx: CycleContext) -> AgentResult:
        if ctx.services.settings.strategy == "ema9":
            return self._run_ema(ctx)
        setups = detect_latest(ctx.frames["5M"], ctx.instrument, ctx.levels, ctx.services.params)
        ctx.setups = setups
        if not setups:
            ctx.halted = True
            return AgentResult(agent=self.name, status=AgentStatus.SKIP, summary="Scanning: no sweep + displacement on the last close.")
        best = max(setups, key=lambda s: (s.level.strength, s.displacement_ratio))
        ctx.setup = best
        unit = "pips" if best.extension_unit == "pips" else "%"
        return AgentResult(
            agent=self.name, status=AgentStatus.OK, confidence=min(1.0, best.displacement_ratio / 3),
            summary=(f"{best.direction} candidate: {best.level.name} {best.level.price:.2f} swept by "
                     f"{best.extension_depth:g}{unit}, displacement {best.displacement_ratio:.2f}x avg body."),
            data={"setup": best.model_dump(), "candidates": len(setups)},
        )
