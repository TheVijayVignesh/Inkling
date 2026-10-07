cmake_minimum_required(VERSION 3.20)
project(jsonlite LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_library(jsonlite json.cpp dump.cpp parser.cpp)
target_include_directories(jsonlite PUBLIC ${CMAKE_CURRENT_SOURCE_DIR})
target_compile_options(jsonlite PRIVATE -Wall -Wextra -Wpedantic -Wshadow)

add_executable(jsonlite_demo main.cpp)
target_link_libraries(jsonlite_demo PRIVATE jsonlite)
