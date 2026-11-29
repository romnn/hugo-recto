{{- /* The Markdown copy of a page, for "Copy page", readers that prefer the source, and llms.txt.
       It is the page's own Markdown with the shortcodes expanded by their Markdown variants.
       A copy is read away from the site, so its links must be absolute: the content links with `ref`, and the links
       written here use permalinks.
       The title becomes the heading unless the text starts with one of its own, and the home page leads with its hero. */ -}}
{{- $text := trim .RenderShortcodes "\n" }}
{{- $parts := slice }}
{{- if not (hasPrefix (trim .RawContent " \n") "# ") }}
  {{- $parts = $parts | append (printf "# %s" .Title) }}
{{- end }}
{{- with and .IsHome .Params.hero }}
  {{- with .lead }}{{ $parts = $parts | append (printf "> %s" .) }}{{ end }}
  {{- with .command }}{{ $parts = $parts | append (printf "```sh\n%s\n```" .) }}{{ end }}
{{- end }}
{{- with $text }}{{ $parts = $parts | append . }}{{ end }}
{{- /* A section without its own text lists what it contains, as its HTML page does. */}}
{{- if and .IsSection (not $text) }}
  {{- $list := slice }}
  {{- range where .Pages.ByWeight "Params.hidden" "!=" true }}
    {{- $list = $list | append (printf "- [%s](%s)%s" .LinkTitle .Permalink (cond (ne .Description "") (printf ": %s" .Description) "")) }}
  {{- end }}
  {{- with $list }}{{ $parts = $parts | append (delimit . "\n") }}{{ end }}
{{- end }}
{{- delimit $parts "\n\n" }}
