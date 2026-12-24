# Run regexes in Ruby's engine. Lines in: base64 pattern, options, base64 text.
require "base64"
decode = ->(text) { Base64.strict_decode64(text).force_encoding("UTF-8") }
flags = { "i" => Regexp::IGNORECASE, "m" => Regexp::MULTILINE, "x" => Regexp::EXTENDED }
STDIN.read.each_line(chomp: true) do |line|
  pattern, options, text = line.split("\t", -1)
  begin
    regex = Regexp.new(decode.(pattern), options.chars.map { |letter| flags.fetch(letter) }.reduce(0, :|))
    found = regex.match(decode.(text))
    puts(found ? found.to_a.map { |group| group ? Base64.strict_encode64(group) : "~" }.join(",") : "-")
  rescue StandardError => error
    puts "!" + Base64.strict_encode64(error.message)
  end
end
