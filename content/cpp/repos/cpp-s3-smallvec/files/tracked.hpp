#pragma once

// An element type that counts what is done to it. NoexceptMove says whether its move operations are noexcept.
template <bool NoexceptMove>
struct Tracked {
    static inline int copies = 0;
    static inline int moves = 0;
    static inline int live = 0;

    int id;

    explicit Tracked(int i) : id(i) { ++live; }
    Tracked(const Tracked& other) : id(other.id) {
        ++copies;
        ++live;
    }
    Tracked(Tracked&& other) noexcept(NoexceptMove) : id(other.id) {
        ++moves;
        ++live;
    }
    Tracked& operator=(const Tracked& other) {
        id = other.id;
        ++copies;
        return *this;
    }
    Tracked& operator=(Tracked&& other) noexcept(NoexceptMove) {
        id = other.id;
        ++moves;
        return *this;
    }
    ~Tracked() { --live; }

    static void reset() {
        copies = 0;
        moves = 0;
    }
};

using Safe = Tracked<true>;
using Risky = Tracked<false>;
