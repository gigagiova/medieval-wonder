// Offline position-based cloth relaxation. Metres, Y up, periodic warp rows.
// Built by drapery.py. There is no native code in the browser.
#include <algorithm>
#include <cmath>
#include <vector>

struct V {
    double x, y, z;
    V operator+(V v) const { return {x + v.x, y + v.y, z + v.z}; }
    V operator-(V v) const { return {x - v.x, y - v.y, z - v.z}; }
    V operator*(double t) const { return {x * t, y * t, z * t}; }
    double dot(V v) const { return x * v.x + y * v.y + z * v.z; }
    double norm() const { return std::sqrt(dot(*this)); }
};

struct Thread {
    int a, b;
    double length, extra, stiffness;
};
struct Pattern {
    V form, outward, seed;
    double width, length, bias, clearance, mobility, reach;
};

extern "C" void settle(int w, int h, const Pattern *cut, V *p) {
    int count = w * h;
    std::vector<V> last(count), bend(count);
    std::vector<Thread> threads;
    auto link = [&](int i, int j, double bias, double stiffness, double shear = 0) {
        double ease =
            (cut[i].width + cut[j].width) * .5 * (1 - bias) + (cut[i].length + cut[j].length) * .5 * bias;
        ease += shear * (cut[i].bias + cut[j].bias) * .5;
        double length = (cut[i].form - cut[j].form).norm();
        threads.push_back({i, j, length, length * ease, stiffness});
    };
    for (int i = 0; i < count; i++) {
        int next = i % w == w - 1 ? i + 1 - w : i + 1;
        p[i] = last[i] = cut[i].form + cut[i].seed;
        link(i, next, 0, .96);
        if (i + w < count) {
            link(i, i + w, 1, .99);
            link(i, next + w, .5, .28, 1);
            link(next, i + w, .5, .28, -1);
        }
    }
    // Open up the excess cloth gradually, like drawing in a belt.
    // Small time steps, alternating sweeps to avoid a preferred bias.
    constexpr double dt = 1. / 615.;
    for (int tick = 0; tick < 620; tick++) {
        double ease = std::min(1., tick / 245.);
        for (int i = 0; i < count; i++) {
            auto old = p[i];
            p[i] = p[i] + (p[i] - last[i]) * (tick > 550 ? .74 : .966);
            p[i].y -= 9.81 * dt * dt;
            last[i] = old;
        }
        for (int k = 0; k < int(threads.size()); k++) {
            auto &e = threads[tick % 2 ? k : threads.size() - 1 - k];
            double a = cut[e.a].mobility, b = cut[e.b].mobility;
            if (a + b == 0)
                continue;
            V v = p[e.b] - p[e.a];
            double distance = std::max(1e-8, v.norm());
            V d = v * ((1 - (e.length + e.extra * ease) / distance) * e.stiffness / (a + b));
            p[e.a] = p[e.a] + d * a;
            p[e.b] = p[e.b] - d * b;
        }
        // Penalise change in discrete curvature along each thread. The
        // reference curvature includes the shoulder and the rolled cuff.
        std::fill(bend.begin(), bend.end(), V{});
        auto curvature = [&](int a, int b, int c) {
            V d = (p[a] - cut[a].form) + (p[c] - cut[c].form) - (p[b] - cut[b].form) * 2;
            bend[a] = bend[a] - d;
            bend[c] = bend[c] - d;
            bend[b] = bend[b] + d * 2;
        };
        for (int i = 0; i < count; i++) {
            curvature(i % w ? i - 1 : i + w - 1, i, (i + 1) % w ? i + 1 : i + 1 - w);
            if (i >= w && i + w < count)
                curvature(i - w, i, i + w);
        }
        for (int i = 0; i < count; i++) {
            auto &c = cut[i];
            V d = p[i] + bend[i] * .035 - c.form;
            // Local tangent plane of the dress form and a motion limit.
            double depth = d.dot(c.outward);
            if (depth < -c.clearance)
                d = d - c.outward * (depth + c.clearance);
            double r = d.norm();
            if (r > c.reach)
                d = d * (c.reach / r);
            p[i] = c.form + d * std::min(.998, c.mobility);
        }
    }
}
