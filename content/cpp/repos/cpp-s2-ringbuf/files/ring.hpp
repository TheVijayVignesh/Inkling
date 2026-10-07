#pragma once
#include <array>
#include <cstddef>
#include <iterator>
#include <optional>
#include <utility>

// A fixed-capacity queue. When it is full, push overwrites the oldest element.
template <typename T, std::size_t N>
class RingBuffer {
    static_assert(N > 0, "capacity must be positive");

public:
    class const_iterator {
    public:
        using iterator_category = std::forward_iterator_tag;
        using value_type = T;
        using difference_type = std::ptrdiff_t;
        using pointer = const T*;
        using reference = const T&;

        const_iterator() = default;
        const_iterator(const RingBuffer* ring, std::size_t index) : ring_(ring), index_(index) {}

        reference operator*() const { return ring_->at_logical(index_); }
        pointer operator->() const { return &ring_->at_logical(index_); }
        const_iterator& operator++() {
            ++index_;
            return *this;
        }
        const_iterator operator++(int) {
            const_iterator before = *this;
            ++index_;
            return before;
        }
        friend bool operator==(const const_iterator& a, const const_iterator& b) {
            return a.ring_ == b.ring_ && a.index_ == b.index_;
        }

    private:
        const RingBuffer* ring_ = nullptr;
        std::size_t index_ = 0;
    };

    bool push(const T& value) {
        const std::size_t tail = (head_ + size_) % N;
        data_[tail] = value;
        if (size_ == N) {
            head_ = (head_ + 1) % N;
            return true;
        }
        ++size_;
        return false;
    }

    std::optional<T> pop_front() {
        if (size_ == 0) {
            return std::nullopt;
        }
        std::optional<T> out(std::move(data_[head_]));
        head_ = (head_ + 1) % N;
        --size_;
        return out;
    }

    const T& front() const { return data_[head_]; }
    const T& back() const { return data_[(head_ + size_) % N]; }

    std::size_t size() const { return size_; }
    static constexpr std::size_t capacity() { return N; }
    bool empty() const { return size_ == 0; }
    bool full() const { return size_ == N; }

    const_iterator begin() const { return const_iterator(this, 0); }
    const_iterator end() const { return const_iterator(this, size_); }

private:
    const T& at_logical(std::size_t i) const { return data_[(head_ + i) % N]; }

    std::array<T, N> data_{};
    std::size_t head_ = 0;
    std::size_t size_ = 0;
};
