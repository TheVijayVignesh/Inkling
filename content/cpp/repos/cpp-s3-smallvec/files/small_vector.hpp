#pragma once
#include <cstddef>
#include <initializer_list>
#include <memory>
#include <new>
#include <type_traits>
#include <utility>

// A vector that keeps its first N elements inside the object and moves to the heap when it grows past N.
// Storage is raw bytes: elements are created with construct_at and ended with destroy_at.
// (Exceptions are off in this build, so the clean-up paths for a throwing constructor are not written.)
template <typename T, std::size_t N>
class SmallVector {
    static_assert(N > 0, "inline capacity must be positive");

public:
    using value_type = T;
    using iterator = T*;
    using const_iterator = const T*;

    SmallVector() noexcept : data_(inline_data()), size_(0), capacity_(N) {}

    SmallVector(std::initializer_list<T> init) : SmallVector() {
        reserve(init.size());
        for (const T& value : init) {
            emplace_back(value);
        }
    }

    SmallVector(const SmallVector& other) : SmallVector() {
        reserve(other.size_);
        std::uninitialized_copy(other.begin(), other.end(), data_);
        size_ = other.size_;
    }

    SmallVector(SmallVector&& other) noexcept(std::is_nothrow_move_constructible_v<T>) : SmallVector() {
        take(std::move(other));
    }

    SmallVector& operator=(const SmallVector& other) {
        clear();
        reserve(other.size_);
        std::uninitialized_copy(other.begin(), other.end(), data_);
        size_ = other.size_;
        return *this;
    }

    SmallVector& operator=(SmallVector&& other) noexcept(std::is_nothrow_move_constructible_v<T>) {
        if (this != &other) {
            clear();
            release();
            take(std::move(other));
        }
        return *this;
    }

    ~SmallVector() {
        clear();
        release();
    }

    template <typename... Args>
    T& emplace_back(Args&&... args) {
        if (size_ == capacity_) {
            return grow_and_emplace(std::forward<Args>(args)...);
        }
        T* slot = std::construct_at(data_ + size_, std::forward<Args>(args)...);
        ++size_;
        return *slot;
    }

    void push_back(const T& value) { emplace_back(value); }
    void push_back(T&& value) { emplace_back(std::move(value)); }

    void pop_back() {
        --size_;
        std::destroy_at(data_ + size_);
    }

    void clear() noexcept {
        std::destroy(data_, data_ + size_);
        size_ = 0;
    }

    void reserve(std::size_t wanted) {
        if (wanted > capacity_) {
            relocate(wanted);
        }
    }

    std::size_t size() const noexcept { return size_; }
    std::size_t capacity() const noexcept { return capacity_; }
    bool empty() const noexcept { return size_ == 0; }
    bool is_inline() const noexcept { return data_ == inline_data(); }

    T& operator[](std::size_t i) { return data_[i]; }
    const T& operator[](std::size_t i) const { return data_[i]; }
    T& back() { return data_[size_ - 1]; }

    iterator begin() noexcept { return data_; }
    iterator end() noexcept { return data_ + size_; }
    const_iterator begin() const noexcept { return data_; }
    const_iterator end() const noexcept { return data_ + size_; }

private:
    T* inline_data() noexcept { return reinterpret_cast<T*>(inline_); }
    const T* inline_data() const noexcept { return reinterpret_cast<const T*>(inline_); }

    static T* allocate(std::size_t count) {
        return static_cast<T*>(::operator new(count * sizeof(T), std::align_val_t(alignof(T))));
    }

    static void deallocate(T* p) noexcept { ::operator delete(p, std::align_val_t(alignof(T))); }

    // Gives the heap block back, if there is one. The elements must already be destroyed.
    void release() noexcept {
        if (!is_inline()) {
            deallocate(data_);
        }
        data_ = inline_data();
        capacity_ = N;
    }

    // Moves the elements into a new block of `new_capacity` slots and frees the old block.
    void relocate(std::size_t new_capacity) {
        T* fresh = allocate(new_capacity);
        for (std::size_t i = 0; i < size_; ++i) {
            std::construct_at(fresh + i, std::move(data_[i]));
        }
        std::destroy(data_, data_ + size_);
        if (!is_inline()) {
            deallocate(data_);
        }
        data_ = fresh;
        capacity_ = new_capacity;
    }

    // The new element is built before the old ones are moved: its arguments may refer to an old element.
    template <typename... Args>
    T& grow_and_emplace(Args&&... args) {
        const std::size_t new_capacity = capacity_ * 2;
        T* fresh = allocate(new_capacity);
        T* slot = std::construct_at(fresh + size_, std::forward<Args>(args)...);
        for (std::size_t i = 0; i < size_; ++i) {
            std::construct_at(fresh + i, std::move_if_noexcept(data_[i]));
        }
        std::destroy(data_, data_ + size_);
        if (!is_inline()) {
            deallocate(data_);
        }
        data_ = fresh;
        capacity_ = new_capacity;
        ++size_;
        return *slot;
    }

    // Steals the heap block, or moves the inline elements. `other` is left empty and inline.
    void take(SmallVector&& other) noexcept(std::is_nothrow_move_constructible_v<T>) {
        if (other.is_inline()) {
            std::uninitialized_move(other.begin(), other.end(), inline_data());
            size_ = other.size_;
            other.clear();
        } else {
            data_ = other.data_;
            size_ = other.size_;
            capacity_ = other.capacity_;
            other.data_ = other.inline_data();
            other.size_ = 0;
            other.capacity_ = N;
        }
    }

    T* data_;
    std::size_t size_;
    std::size_t capacity_;
    alignas(T) unsigned char inline_[sizeof(T) * N];
};
