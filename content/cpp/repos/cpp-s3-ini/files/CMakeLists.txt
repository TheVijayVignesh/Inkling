cmake_minimum_required(VERSION 3.20)
project(ini LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

add_library(ini STATIC ini.cpp report.cpp strutil.cpp)
target_include_directories(ini PUBLIC ${CMAKE_CURRENT_SOURCE_DIR})
target_compile_options(ini PRIVATE -Wall -Wextra -Wpedantic -Wshadow)

add_executable(ini_demo main.cpp)
target_link_libraries(ini_demo PRIVATE ini)
