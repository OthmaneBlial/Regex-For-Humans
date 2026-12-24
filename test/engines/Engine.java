// Run regexes in java.util.regex. Lines in: base64 pattern, options, base64 text.
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.*;

class Engine {
  static String decode(String text) {
    return new String(Base64.getDecoder().decode(text), StandardCharsets.UTF_8);
  }

  static String encode(String text) {
    return Base64.getEncoder().encodeToString(text.getBytes(StandardCharsets.UTF_8));
  }

  public static void main(String[] args) throws IOException {
    BufferedReader input = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
    for (String line; (line = input.readLine()) != null; ) {
      String[] parts = line.split("\t", -1);
      try {
        int flags = 0;
        if (parts[1].contains("i")) flags |= Pattern.CASE_INSENSITIVE;
        if (parts[1].contains("m")) flags |= Pattern.MULTILINE;
        if (parts[1].contains("s")) flags |= Pattern.DOTALL;
        if (parts[1].contains("x")) flags |= Pattern.COMMENTS;
        Matcher found = Pattern.compile(decode(parts[0]), flags).matcher(decode(parts[2]));
        if (!found.find()) {
          System.out.println("-");
          continue;
        }
        StringJoiner groups = new StringJoiner(",");
        for (int index = 0; index <= found.groupCount(); index++)
          groups.add(found.group(index) == null ? "~" : encode(found.group(index)));
        System.out.println(groups);
      } catch (RuntimeException error) {
        System.out.println("!" + encode(String.valueOf(error.getMessage())));
      }
    }
  }
}
