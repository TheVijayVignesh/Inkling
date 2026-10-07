cmake_minimum_required(VERSION 3.20)
project(lrucache LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# lru_cache.hpp is a template and has no source file; only the statistics formatter is compiled.
add_library(cachestats STATIC stats.cpp)
target_include_directories(cachestats PUBLIC ${CMAKE_CURRENT_SOURCE_DIR})

add_executable(cache_demo main.cpp)
target_link_libraries(cache_demo PRIVATE cachestats)
target_compile_options(cache_demo PRIVATE -Wall -Wextra -Wpedantic -Wshadow)
