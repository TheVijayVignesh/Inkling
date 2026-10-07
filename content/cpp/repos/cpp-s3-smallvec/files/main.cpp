#include <iostream>
#include <string>

#include "check.hpp"
#include "small_vector.hpp"
#include "tracked.hpp"

int main() {
    SmallVector<int, 4> v;
    for (int i = 1; i <= 5; ++i) {
        v.push_back(i * 10);
    }
    std::cout << "size " << v.size() << " capacity " << v.capacity() << " inline " << (v.is_inline() ? "yes" : "no")
              << "\n";
    CHECK(v[4] == 50);

    SmallVector<int, 4> copy = v;
    copy.push_back(99);
    std::cout << "copy " << copy.size() << " original " << v.size() << "\n";
    CHECK(copy.back() == 99);

    SmallVector<std::string, 2> names{"ann", "bo"};
    SmallVector<std::string, 2> moved = std::move(names);
    std::cout << "moved " << moved.size() << " source " << names.size() << "\n";
    CHECK(moved[1] == "bo");

    Safe::reset();
    Risky::reset();
    {
        SmallVector<Safe, 2> safe;
        SmallVector<Risky, 2> risky;
        for (int i = 0; i < 3; ++i) {
            safe.emplace_back(i);
            risky.emplace_back(i);
        }
    }
    std::cout << "safe copies " << Safe::copies << " moves " << Safe::moves << "\n";
    std::cout << "risky copies " << Risky::copies << " moves " << Risky::moves << "\n";
    std::cout << "live " << Safe::live + Risky::live << "\n";
    CHECK(Safe::live + Risky::live == 0);

    std::cout << "checks " << check::total() << " failed " << check::failed() << "\n";
    return check::failed() == 0 ? 0 : 1;
}
