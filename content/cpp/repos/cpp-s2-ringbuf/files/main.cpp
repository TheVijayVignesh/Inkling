#include <iostream>

#include "ring.hpp"

// Counts how often it is copied and moved.
struct Tracked {
    int id = 0;
    static inline int copies = 0;
    static inline int moves = 0;

    Tracked() = default;
    explicit Tracked(int i) : id(i) {}
    Tracked(const Tracked& other) : id(other.id) { ++copies; }
    Tracked(Tracked&& other) noexcept : id(other.id) { ++moves; }
    Tracked& operator=(const Tracked& other) {
        id = other.id;
        ++copies;
        return *this;
    }
    Tracked& operator=(Tracked&& other) noexcept {
        id = other.id;
        ++moves;
        return *this;
    }
};

int main() {
    RingBuffer<int, 4> ring;
    for (int v = 1; v <= 6; ++v) {
        ring.push(v);
    }
    std::cout << "size " << ring.size() << " front " << ring.front() << "\n";
    std::cout << "items:";
    for (int v : ring) {
        std::cout << " " << v;
    }
    std::cout << "\n";
    auto first = ring.pop_front();
    std::cout << "popped " << *first << " left " << ring.size() << "\n";

    RingBuffer<Tracked, 3> logs;
    logs.push(Tracked(1));
    const RingBuffer<Tracked, 3> snapshot = logs;
    std::cout << "snapshot " << snapshot.size() << " copies " << Tracked::copies
              << " moves " << Tracked::moves << "\n";
    return 0;
}
