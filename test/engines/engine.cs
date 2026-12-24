// Run regexes in .NET. Lines in: base64 pattern, options, base64 text.
using System.Text;
using System.Text.RegularExpressions;

string Decode(string text) => Encoding.UTF8.GetString(Convert.FromBase64String(text));
string Encode(string text) => Convert.ToBase64String(Encoding.UTF8.GetBytes(text));
while (Console.ReadLine() is { } line)
{
    var parts = line.Split('\t');
    try
    {
        var options = RegexOptions.CultureInvariant;
        if (parts[1].Contains('i')) options |= RegexOptions.IgnoreCase;
        if (parts[1].Contains('m')) options |= RegexOptions.Multiline;
        if (parts[1].Contains('s')) options |= RegexOptions.Singleline;
        if (parts[1].Contains('x')) options |= RegexOptions.IgnorePatternWhitespace;
        if (parts[1].Contains('n')) options |= RegexOptions.ExplicitCapture;
        var found = Regex.Match(Decode(parts[2]), Decode(parts[0]), options);
        Console.WriteLine(found.Success
            ? string.Join(",", found.Groups.Values.Select(group => group.Success ? Encode(group.Value) : "~"))
            : "-");
    }
    catch (ArgumentException error)
    {
        Console.WriteLine("!" + Encode(error.Message));
    }
}
