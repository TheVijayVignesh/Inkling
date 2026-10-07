#include <iostream>
#include <string>
#include <vector>

#include "event_bus.hpp"

int main() {
    EventBus bus;
    std::vector<std::string> log;

    bus.subscribe("greet", [&log](const std::string& who) { log.push_back("hello " + who); });
    const auto counter = bus.subscribe("greet", [n = 0](const std::string&) mutable {
        ++n;
        std::cout << "greeting #" << n << "\n";
    });
    bus.subscribe("audit", [](const std::string& what) { std::cout << "audit: " << what << "\n"; });

    const int called = bus.publish("greet", "ann");
    bus.publish("greet", "bo");
    bus.publish("audit", "login");
    std::cout << "called " << called << " log " << log.size() << "\n";

    bus.unsubscribe(counter);
    bus.publish("greet", "cy");
    std::cout << "after unsubscribe log " << log.size() << " count " << bus.count("greet") << "\n";
    return 0;
}
