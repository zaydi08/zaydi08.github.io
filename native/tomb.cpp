// Browser binding for zaydi08/physics-engine. Built by native/build.sh.
#include <emscripten/emscripten.h>
#include <variant>
#include <vector>
#include "phys/body.hpp"
#include "phys/forces.hpp"
#include "phys/world.hpp"

using namespace phys;

static World make_world() {
    World::Settings s;
    s.threads = 1;  // one browser thread; the engine gives the same result for any count
    return World{s};
}
static World world = make_world();
static std::vector<float> out;  // per body: position xyz, orientation xyzw, awake

extern "C" {
EMSCRIPTEN_KEEPALIVE void clear_world() { world.clear(); }

EMSCRIPTEN_KEEPALIVE int add_box(float x, float y, float z, float hx, float hy, float hz, float mass) {
    Body b = make_body(Box{Vec3{hx, hy, hz}}, mass, Vec3{x, y, z});
    b.restitution = 0.05f;
    b.friction = 0.7f;
    return static_cast<int>(world.add_body(b));
}
EMSCRIPTEN_KEEPALIVE int add_ball(float x, float y, float z, float r, float mass, float vx, float vy, float vz) {
    Body b = make_body(Sphere{r}, mass, Vec3{x, y, z});
    b.velocity = Vec3{vx, vy, vz};
    b.restitution = 0.2f;
    return static_cast<int>(world.add_body(b));
}
EMSCRIPTEN_KEEPALIVE void set_material(int id, float restitution, float friction) {
    Body& b = world.body(static_cast<BodyId>(id));
    b.restitution = restitution;
    b.friction = friction;
}
EMSCRIPTEN_KEEPALIVE void move_body(int id, float x, float y, float z) {
    world.body(static_cast<BodyId>(id)).position = Vec3{x, y, z};
}
EMSCRIPTEN_KEEPALIVE void throw_body(int id, float x, float y, float z, float vx, float vy, float vz) {
    Body& b = world.body(static_cast<BodyId>(id));
    b.position = Vec3{x, y, z};
    b.velocity = Vec3{vx, vy, vz};
    b.angular_velocity = Vec3{};
}
EMSCRIPTEN_KEEPALIVE int blast(float x, float y, float z, float radius, float impulse) {
    Explosion e;
    e.center = Vec3{x, y, z};
    e.radius = radius;
    e.impulse = impulse;
    return static_cast<int>(explode(world, e));
}
EMSCRIPTEN_KEEPALIVE void set_gravity(float g) {
    world.settings().gravity = Vec3{0, g, 0};
    world.wake_all();
}
EMSCRIPTEN_KEEPALIVE void step(float dt) { world.step(dt); }
EMSCRIPTEN_KEEPALIVE int count() { return static_cast<int>(world.bodies().size()); }
EMSCRIPTEN_KEEPALIVE int contact_count() { return static_cast<int>(world.contacts().size()); }
EMSCRIPTEN_KEEPALIVE float* state() {
    out.clear();
    for (const Body& b : world.bodies()) {
        const auto& q = b.orientation;
        out.insert(out.end(), {b.position.x, b.position.y, b.position.z, q.x, q.y, q.z, q.w, b.awake ? 1.f : 0.f});
    }
    return out.data();
}
}
