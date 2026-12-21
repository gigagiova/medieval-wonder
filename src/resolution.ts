// Keep the controller independent of the debug HUD and optional GPU timers.
// The CPU interval stops before the post-processing/render submission.
export class ResolutionController {
  private samples = new Float64Array(20);
  private count = 0;
  private cpuBound = 0;
  private fast = 0;
  private settle = 0;
  private slow = 0;

  reset() {
    this.slow = this.fast = this.count = this.cpuBound = 0;
  }

  sample(ratio: number, ceiling: number, frame: number, cpu: number) {
    if (!(frame > 0)) return ratio;
    this.samples[this.count++] = frame;
    const cpuLimited = cpu >= 1 / 40 && cpu >= frame * 0.7;
    if (cpuLimited) this.cpuBound++;
    // Waiting another 60 frames after a resize can strand a slow phone
    // for several seconds. Only bypass that wait for persistent overload.
    this.slow = frame > .055 && !cpuLimited ? this.slow + 1 : 0;
    if (this.slow >= 8 && ratio > .57) {
      this.reset();
      this.settle = 2;
      return Math.max(.55, ratio * .75);
    }
    if (this.count !== this.samples.length) return ratio;
    const busy = this.cpuBound >= this.count / 2;
    this.cpuBound = this.count = 0;
    if (this.settle > 0) {
      this.settle--;
      return ratio;
    }
    // A shader compilation or streaming stall should not blur the next street.
    this.samples.sort();
    const median = (this.samples[9] + this.samples[10]) * 0.5;
    this.fast = median < 1 / 55 ? this.fast + 1 : 0;
    let next = ratio;
    if (median > 1 / 40 && !busy) next = Math.max(0.55, ratio * (median > 1 / 20 ? 0.75 : 0.88));
    else if (this.fast >= 3) next = Math.min(ceiling, ratio * 1.1);
    if (Math.abs(next - ratio) <= 0.02) return ratio;
    this.settle = 2;
    this.slow = this.fast = 0;
    return next;
  }
}
