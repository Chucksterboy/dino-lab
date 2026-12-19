import { bloodLossStaminaMultiplier } from '../lib/bleeding';
import { num } from '../lib/ui';

export function BloodControl({percent, onChange, label}: {percent: number; onChange: (next: number) => void; label: string}) {
  return <label className="blood-control">
    <span>Blood left <strong>{percent}%</strong></span>
    <input aria-label={label} type="range" min={0} max={100} step={1} value={percent} onChange={event=>onChange(+event.target.value)}/>
    <span>Stamina cost <strong>{num(bloodLossStaminaMultiplier(percent), 2)}×</strong></span>
  </label>;
}
