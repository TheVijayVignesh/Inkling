#pragma once
#include <iostream>

namespace check {

inline int& total() {
    static int n = 0;
    return n;
}

inline int& failed() {
    static int n = 0;
    return n;
}

inline void record(bool ok, const char* text, int line) {
    ++total();
    if (!ok) {
        ++failed();
        std::cout << "FAILED line " << line << ": " << text << "\n";
    }
}

}  // namespace check

#define CHECK(expr) ::check::record((expr), #expr, __LINE__)
