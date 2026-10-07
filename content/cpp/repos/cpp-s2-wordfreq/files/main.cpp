#include <iostream>
#include <string>

#include "words.hpp"

int main() {
    const std::string text =
        "The quick fox met the lazy dog. The dog said: don't chase the fox, "
        "fox, and the fox ran. A dog is a dog.";
    const std::vector<std::string_view> words = split_words(text);
    std::cout << "words: " << words.size() << "\n";
    for (const Count& entry : top_words(text, 4)) {
        std::cout << entry.word << " " << entry.count << "\n";
    }
    return 0;
}
