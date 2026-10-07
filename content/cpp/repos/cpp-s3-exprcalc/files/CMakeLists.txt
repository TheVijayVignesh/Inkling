cmake_minimum_required(VERSION 3.20)
project(exprcalc LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_library(exprcalc STATIC lexer.cpp parser.cpp ast.cpp)
target_include_directories(exprcalc PUBLIC ${CMAKE_CURRENT_SOURCE_DIR})
target_compile_options(exprcalc PRIVATE -Wall -Wextra -Wpedantic -Wshadow)

add_executable(calc main.cpp)
target_link_libraries(calc PRIVATE exprcalc)
