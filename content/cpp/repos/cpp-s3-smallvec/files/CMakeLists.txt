cmake_minimum_required(VERSION 3.20)
project(smallvec LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Header-only: an INTERFACE target carries the include path and the standard.
add_library(smallvec INTERFACE)
target_include_directories(smallvec INTERFACE ${CMAKE_CURRENT_SOURCE_DIR})
target_compile_features(smallvec INTERFACE cxx_std_23)

add_executable(smallvec_demo main.cpp)
target_link_libraries(smallvec_demo PRIVATE smallvec)
target_compile_options(smallvec_demo PRIVATE -Wall -Wextra -Wpedantic -Wshadow)
