#pragma once
#include <cstddef>
#include <functional>
#include <string>
#include <vector>

// A tiny publish/subscribe bus. Handlers are stored as std::function and called in subscription order.
class EventBus {
public:
    using Handler = std::function<void(const std::string& payload)>;
    using Id = int;

    Id subscribe(const std::string& topic, Handler handler);
    bool unsubscribe(Id id);
    int publish(const std::string& topic, const std::string& payload) const;
    std::size_t count(const std::string& topic) const;

private:
    struct Entry {
        Id id;
        std::string topic;
        Handler handler;
    };

    std::vector<Entry> entries_;
    Id next_id_ = 1;
};
