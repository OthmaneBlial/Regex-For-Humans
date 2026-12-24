// Run regexes in Go's regexp package. Lines in: base64 pattern, options, base64 text.
package main

import (
	"bufio"
	"encoding/base64"
	"fmt"
	"os"
	"regexp"
	"strings"
)

func decode(text string) string {
	data, _ := base64.StdEncoding.DecodeString(text)
	return string(data)
}

func main() {
	input := bufio.NewScanner(os.Stdin)
	input.Buffer(nil, 1<<24)
	for input.Scan() {
		parts := strings.Split(input.Text(), "\t")
		pattern := decode(parts[0])
		if parts[1] != "" {
			pattern = "(?" + parts[1] + ")" + pattern
		}
		compiled, err := regexp.Compile(pattern)
		if err != nil {
			fmt.Println("!" + base64.StdEncoding.EncodeToString([]byte(err.Error())))
			continue
		}
		text := decode(parts[2])
		spans := compiled.FindStringSubmatchIndex(text)
		if spans == nil {
			fmt.Println("-")
			continue
		}
		groups := []string{}
		for index := 0; index < len(spans); index += 2 {
			if spans[index] < 0 {
				groups = append(groups, "~")
			} else {
				groups = append(groups, base64.StdEncoding.EncodeToString([]byte(text[spans[index]:spans[index+1]])))
			}
		}
		fmt.Println(strings.Join(groups, ","))
	}
}
