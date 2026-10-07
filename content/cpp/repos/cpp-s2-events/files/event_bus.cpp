#include "event_bus.hpp"

#include <algorithm>
#include <utility>

EventBus::Id EventBus::subscribe(const std::string& topic, Handler handler) {
    const Id id = next_id_++;
    entries_.push_back({id, topic, std::move(handler)});
    return id;
}

bool EventBus::unsubscribe(Id id) {
    auto last = std::remove_if(entries_.begin(), entries_.end(),
                               [id](const Entry& entry) { return entry.id == id; });
    return last != entries_.end();
}

int EventBus::publish(const std::string& topic, const std::string& payload) const {
    int called = 0;
    for (const Entry& entry : entries_) {
        if (entry.topic == topic) {
            entry.handler(payload);
            ++called;
        }
    }
    return called;
}

std::size_t EventBus::count(const std::string& topic) const {
    return static_cast<std::size_t>(std::count_if(
        entries_.begin(), entries_.end(), [&topic](const Entry& entry) { return entry.topic == topic; }));
}
