// c++ -O3 -std=c++17 tools/holes/islands.cpp -o islands
// ./islands output-directory > output-directory/islands.csv
// Join mesh components by actual contact across materials and chunk seams.
// Conservative triangle SAT (Möller, 1997) with a small contact tolerance.
#include <algorithm>
#include <cassert>
#include <cmath>
#include <cstdio>
#include <fstream>
#include <numeric>
#include <string>
#include <vector>
using namespace std;
struct V {
  float p[3];
  float operator[](int i) const { return p[i]; }
  V operator-(V b) const { return {p[0] - b[0], p[1] - b[1], p[2] - b[2]}; }
  V cross(V b) const {
    return {p[1] * b[2] - p[2] * b[1], p[2] * b[0] - p[0] * b[2],
            p[0] * b[1] - p[1] * b[0]};
  }
  float dot(V b) const { return p[0] * b[0] + p[1] * b[1] + p[2] * b[2]; }
};
struct Tri {
  V v[3];
};
constexpr float tol = .018f;
struct Box {
  V lo = {1e8, 1e8, 1e8}, hi = {-1e8, -1e8, -1e8};
  void add(V v) {
    for (int k = 0; k < 3; k++) {
      lo.p[k] = min(lo[k], v[k]);
      hi.p[k] = max(hi[k], v[k]);
    }
  }
  bool overlaps(const Box &b) const {
    for (int k = 0; k < 3; k++)
      if (lo[k] > b.hi[k] + tol || hi[k] < b.lo[k] - tol)
        return false;
    return true;
  }
};
bool touch(const Tri &a, const Tri &b) {
  V x[3], y[3];
  for (int i = 0; i < 3; i++) {
    x[i] = a.v[(i + 1) % 3] - a.v[i];
    y[i] = b.v[(i + 1) % 3] - b.v[i];
    for (auto v : b.v) {
      V d = a.v[i] - v;
      if (d.dot(d) <= tol * tol)
        return true;
    }
  }
  auto apart = [&](V axis) {
    float a0 = 1e18f, a1 = -1e18f, b0 = 1e18f, b1 = -1e18f;
    for (int i = 0; i < 3; i++) {
      float p = axis.dot(a.v[i] - a.v[0]), q = axis.dot(b.v[i] - a.v[0]);
      a0 = min(a0, p);
      a1 = max(a1, p);
      b0 = min(b0, q);
      b1 = max(b1, q);
    }
    float d = max(a0 - b1, b0 - a1);
    return d > 0 && d * d > tol * tol * axis.dot(axis);
  };
  V n = x[0].cross(x[1]), m = y[0].cross(y[1]);
  if (apart(n) || apart(m))
    return false;
  for (V u : x) {
    if (apart(n.cross(u)))
      return false;
    for (V v : y)
      if (apart(u.cross(v)))
        return false;
  }
  for (V v : y)
    if (apart(m.cross(v)))
      return false;
  return true;
}
vector<Tri> tri;
vector<int> ids, parent;
int root(int i) {
  int a = i;
  while (parent[a] != a)
    a = parent[a];
  while (parent[i] != i) {
    int next = parent[i];
    parent[i] = a;
    i = next;
  }
  return a;
}
struct Node {
  Box box;
  int first, last, left = 0, right = 0;
};
vector<Node> nodes;
int build(int l, int r) {
  int k = nodes.size();
  nodes.push_back({{}, l, r});
  Box b;
  for (int i = l; i < r; i++)
    for (V v : tri[ids[i]].v)
      b.add(v);
  nodes[k].box = b;
  if (r - l <= 10)
    return k;
  V span = b.hi - b.lo;
  int axis = span[1] > span[0] ? 1 : 0;
  if (span[2] > span[axis])
    axis = 2;
  int mid = (l + r) / 2;
  nth_element(
      ids.begin() + l, ids.begin() + mid, ids.begin() + r,
      [&](int i, int j) { return tri[i].v[0][axis] < tri[j].v[0][axis]; });
  nodes[k].left = build(l, mid);
  nodes[k].right = build(mid, r);
  return k;
}
void visit(int a, int b) {
  const Node &p = nodes[a], &q = nodes[b];
  if (!p.box.overlaps(q.box))
    return;
  if (a == b && p.left) {
    visit(p.left, p.left);
    visit(p.right, p.right);
    visit(p.left, p.right);
    return;
  }
  if (q.left && q.last - q.first >= p.last - p.first) {
    visit(a, q.left);
    visit(a, q.right);
    return;
  }
  if (p.left) {
    visit(p.left, b);
    visit(p.right, b);
    return;
  }
  for (int i = p.first; i < p.last; i++) {
    int x = ids[i], u = root(x);
    Box box;
    for (V v : tri[x].v)
      box.add(v);
    for (int j = a == b ? i + 1 : q.first; j < q.last; j++) {
      int y = ids[j], v = root(y);
      if (u == v)
        continue;
      Box other;
      for (V z : tri[y].v)
        other.add(z);
      if (box.overlaps(other) && touch(tri[x], tri[y])) {
        parent[max(u, v)] = min(u, v);
        u = min(u, v);
      }
    }
  }
}
int main(int argc, char **argv) {
  if (argc != 2)
    return 1;
  string dir = argv[1];
  ifstream f(dir + "/mat", ios::binary | ios::ate);
  if (!f || f.tellg() <= 0)
    return 1;
  int n = f.tellg();
  f.seekg(0);
  vector<unsigned char> mat(n);
  f.read((char *)mat.data(), n);
  tri.resize(n);
  if (!ifstream(dir + "/pos", ios::binary)
           .read((char *)tri.data(), n * sizeof(Tri)))
    return 1;
  parent.resize(n + 1);
  for (int i = 0; i < n; i++) {
    auto &t = tri[i].v;
    V normal = (t[1] - t[0]).cross(t[2] - t[0]);
    if (!(normal.dot(normal) > 0) || mat[i] == 40)
      continue;
    ids.push_back(i);
    parent[i] = mat[i] == 1 ? n : i;
  }
  parent[n] = n;
  build(0, ids.size());
  visit(0, 0);
  vector<int> sizes(n + 1);
  int ground = root(n);
  for (int i : ids)
    ++sizes[root(i)];
  for (int i : ids)
    if (root(i) != ground)
      printf("%d,%d,%d,%d\n", root(i), sizes[root(i)], i, mat[i]);
}
