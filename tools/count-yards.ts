import { layoutTown } from '../src/benevento/layout';
import { planPlot } from '../src/benevento/plotfill';
const { plots } = layoutTown();
const totals: Record<string, number> = {};
let empty = 0;
for (const p of plots) {
  const plan = planPlot(p);
  totals.archways = (totals.archways ?? 0) + plan.ruins.filter((w) => w.open && !w.profile).length;
  totals.rooms = (totals.rooms ?? 0) + plan.ruins.filter((w) => w.profile === 'front').length;
  totals.canopies = (totals.canopies ?? 0) + plan.shells.filter((w) => w.roof).length;
  for (const [name, values] of Object.entries(plan)) {
    if (Array.isArray(values))
      totals[name] = (totals[name] ?? 0) + (name === 'tufts' ? values.length / 3 : values.length);
  }
  if (
    p.free &&
    p.free.length > 12 &&
    ![
      plan.huts,
      plan.beds,
      plan.vines,
      plan.trees,
      plan.pens,
      plan.stacks,
      plan.graves,
      plan.ruins,
      plan.woodpiles,
      plan.spoil,
    ].some((a) => a.length)
  )
    empty++;
}
console.log(plots.length, 'plots,', empty, 'without large features', totals);
