// Replay the cameras ranked by review.py against any compatible scene export.
// Two depth buffers allow a culled face to be compared with the drawn surface.
// Use for triage only. Close triangles straddling the eye plane are skipped.
#include <algorithm>
#include <array>
#include <cmath>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;
struct V {
  float x, y, z;
  V operator+(V b) const { return {x + b.x, y + b.y, z + b.z}; }
  V operator-(V b) const { return {x - b.x, y - b.y, z - b.z}; }
  V operator*(float b) const { return {x * b, y * b, z * b}; }
  float dot(V b) const { return x * b.x + y * b.y + z * b.z; }
  V cross(V b) const {
    return {y * b.z - z * b.y, z * b.x - x * b.z, x * b.y - y * b.x};
  }
  V unit() const { return (*this) * (1.f / sqrtf(dot(*this) + 1.e-20f)); }
};
struct Face {
  V a, b, c;
};
struct Box {
  V l = {1e8, 1e8, 1e8}, r = {-1e8, -1e8, -1e8};
  void add(V v) {
    l = {min(l.x, v.x), min(l.y, v.y), min(l.z, v.z)};
    r = {max(r.x, v.x), max(r.y, v.y), max(r.z, v.z)};
  }
  bool near(V p) {
    return l.x < p.x + 15 && r.x > p.x - 15 && l.y < p.y + 15 &&
           r.y > p.y - 15 && l.z < p.z + 15 && r.z > p.z - 15;
  }
};
constexpr int W = 240, H = 160, N = W * H;
int main(int argc, char **argv) {
  if (argc != 2) {
    cerr << "usage: cards directory < cameras.txt\n";
    return 1;
  }
  string dir = argv[1];
  filesystem::create_directories(dir + "/cards");
  int n = filesystem::file_size(dir + "/mat");
  vector<Face> p(n);
  if (!ifstream(dir + "/pos", ios::binary)
           .read((char *)p.data(), n * sizeof(Face)))
    return 1;
  vector<unsigned char> mat(n), island(n);
  ifstream(dir + "/mat", ios::binary).read((char *)mat.data(), n);
  int a, b, k, m;
  char c;
  ifstream f(dir + "/islands.csv");
  if (!f)
    return 1;
  while (f >> a >> c >> b >> c >> k >> c >> m)
    island.at(k) = 1;
  constexpr int stride = 256;
  vector<Box> boxes((n + stride - 1) / stride);
  for (int i = 0; i < n; i++) {
    auto &b = boxes[i / stride];
    b.add(p[i].a);
    b.add(p[i].b);
    b.add(p[i].c);
  }
  V o, g;
  while (cin >> k >> o.x >> o.y >> o.z >> g.x >> g.y >> g.z) {
    V F = (g - o).unit(), R = F.cross({0, 1, 0}).unit(), U = F.cross(R);
    float front[N] = {}, back[N] = {}, grey[N] = {};
    bool detached[N] = {};
    auto proj = [&](V q) {
      q = q - o;
      float d = q.dot(F);
      if (d < .04)
        return V{0, 0, -1};
      return V{W * .5f + q.dot(R) * 180 / d, H * .5f + q.dot(U) * 180 / d,
               1 / d};
    };
    for (int j = 0; j < (int)boxes.size(); j++) {
      if (!boxes[j].near(o))
        continue;
      for (int i = j * stride; i < min(n, (j + 1) * stride); i++) {
        auto &t = p[i];
        V a = proj(t.a), b = proj(t.b), c = proj(t.c);
        if (min({a.z, b.z, c.z}) < 0 || max({a.z, b.z, c.z}) > 25)
          continue;
        int x0 = max(0, (int)ceilf(min({a.x, b.x, c.x}))),
            x1 = min(W - 1, (int)floorf(max({a.x, b.x, c.x})));
        if (x0 > x1)
          continue;
        int y0 = max(0, (int)ceilf(min({a.y, b.y, c.y}))),
            y1 = min(H - 1, (int)floorf(max({a.y, b.y, c.y})));
        if (y0 > y1)
          continue;
        V u = b - a, v = c - a;
        float det = u.x * v.y - u.y * v.x;
        if (abs(det) < 1e-8)
          continue;
        V norm = (t.b - t.a).cross(t.c - t.a).unit();
        bool inside = norm.dot(t.a - o) > 0 && mat[i] != 40;
        float sh = .48 + .31 * norm.dot({.3, .82, -.4}) + .077 * (mat[i] % 4);
        for (int y = y0; y <= y1; y++)
          for (int x = x0; x <= x1; x++) {
            float r = ((x - a.x) * v.y - (y - a.y) * v.x) / det,
                  s = (u.x * (y - a.y) - u.y * (x - a.x)) / det;
            if (r < -.00001 || s < -.00001 || r + s > 1.00001)
              continue;
            float d = a.z + u.z * r + v.z * s;
            int pix = y * W + x;
            if (inside) {
              if (mat[i] != 1)
                back[pix] = max(back[pix], d);
            } else if (d > front[pix]) {
              front[pix] = d;
              grey[pix] = sh;
              detached[pix] = island[i];
            }
          }
      }
    }
    unsigned char col[N * 3];
    int bad = 0, loose = 0, slits = 0;
    // A background pixel in a narrow slot with similarly deep surfaces
    // on both sides is worth checking even when no backface is exposed.
    // Count runs of at least 5 pixels to reduce isolated aliasing.
    auto slot = [&](int i, int d) {
      float a = front[i - 2 * d], b = front[i + 2 * d];
      return min(a, b) > .09 && abs(a - b) < .07 * min(a, b) &&
             front[i] < .6 * min(a, b);
    };
    for (int y = 2; y < H - 2; y++)
      for (int x = 2; x < W - 2; x++) {
        int i = y * W + x;
        for (int d : {1, W}) {
          int step = d == 1 ? W : 1;
          bool run = true;
          for (int j = -2; j <= 2; j++)
            if (!slot(i + j * step, d)) {
              run = false;
              break;
            }
          if (run) {
            slits++;
            break;
          }
        }
      }
    for (int i = 0; i < N; i++) {
      float sh = grey[i];
      V rgb = front[i] < .065 ? V{79, 129, 161} : V{217, 211, 190} * sh;
      if (detached[i]) {
        rgb = {240, 126 + 60 * sh, 0};
        loose++;
      }
      if (back[i] > .065 && 1 / back[i] + .018 < 1 / front[i]) {
        rgb = {255, 8, 88};
        bad++;
      }
      col[i * 3] = rgb.x;
      col[i * 3 + 1] = rgb.y;
      col[i * 3 + 2] = rgb.z;
    }
    cout << k << " " << bad << " " << loose << " " << slits << "\n";
    ofstream out(dir + "/cards/" + to_string(k) + ".ppm", ios::binary);
    out << "P6\n" << W << " " << H << "\n255\n";
    if (!out.write((char *)col, sizeof(col)))
      return 1;
  }
}
