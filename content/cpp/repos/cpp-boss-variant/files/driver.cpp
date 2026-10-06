// Inkling driver (not part of mapbox/variant): a variant holds a handle that
// reports when it is copied, moved or destroyed. The program then assigns a
// variant to itself, once by copy and once by move, and checks what is left.
#include <iostream>
#include <string>
#include <utility>
#include "include/mapbox/variant.hpp"

struct Handle {
    std::string name;
    explicit Handle(std::string n) : name(std::move(n)) { std::cout << "  make " << name << "\n"; }
    Handle(const Handle &other) : name(other.name) { std::cout << "  copy " << name << "\n"; }
    Handle(Handle &&other) noexcept : name(std::move(other.name)) { std::cout << "  move " << name << "\n"; }
    ~Handle() { std::cout << "  drop " << name << "\n"; }
};

using Slot = mapbox::util::variant<Handle, int>;

int main() {
    Slot a{Handle{"alpha"}};
    std::cout << "assign a to itself (copy):\n";
    const Slot &same = a;
    a = same;
    std::cout << "a still holds a value: " << (a.valid() ? "yes" : "no") << "\n";

    Slot b{Handle{"beta"}};
    std::cout << "assign b to itself (move):\n";
    Slot &alias = b;
    b = std::move(alias);
    std::cout << "b still holds a value: " << (b.valid() ? "yes" : "no") << "\n";

    std::cout << "end of main\n";
    return 0;
}
