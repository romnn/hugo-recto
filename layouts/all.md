{{- /* The Markdown copy of a page, for "Copy page", readers that prefer the source, and llms.txt.
       It is the page's own Markdown with the shortcodes expanded by their Markdown variants.
       A copy is read away from the site, so its links must be absolute: the content links with `ref`, the links written
       here use permalinks, and images are resolved below.
       The title becomes the heading unless the text starts with one of its own, and the home page leads with its hero. */ -}}
{{- $text := trim .RenderShortcodes "\n" }}

{{- /* Outside code fences, each image gets the absolute address of what the page shows: the page's or the site's
       resource of that name, as Hugo's own image hook finds it, or else the address resolved against the page's.
       Attributes, such as a `{.class}` line under a paragraph or a heading's `{#id}`, style the page and are left out. */}}
{{- $page := . }}
{{- $base := urls.Parse .Permalink }}
{{- $lines := slice }}
{{- $fence := "" }}
{{- range split $text "\n" }}
  {{- $line := . }}
  {{- if $fence }}
    {{- /* A fence closes with a line of at least as many of its characters. */}}
    {{- if findRE (printf `^\s*%s+\s*$` $fence) $line 1 }}{{ $fence = "" }}{{ end }}
  {{- else }}
    {{- with findRE "^\\s*(`{3,}|~{3,})" $line 1 }}
      {{- $fence = strings.TrimLeft " \t" (index . 0) }}
    {{- else }}
      {{- if findRE `^\{[.#][^{}]*\}\s*$` $line 1 }}{{ continue }}{{ end }}
      {{- $line = replaceRE `^(#{1,6}\s.*?)\s*\{[.#][^{}]*\}\s*$` "$1" $line }}
      {{- range findRESubmatch `!\[[^\]]*\]\(([^)\s]+)` $line }}
        {{- $url := urls.Parse (index . 1) }}
        {{- $absolute := ($base.ResolveReference $url).String }}
        {{- if and (not $url.IsAbs) $url.Path }}
          {{- with or ($page.Resources.Get (strings.TrimPrefix "./" $url.Path)) (resources.Get $url.Path) }}
            {{- $absolute = .Permalink }}
          {{- end }}
        {{- end }}
        {{- $line = replace $line (index . 0) (printf "%s%s" (strings.TrimSuffix (index . 1) (index . 0)) $absolute) }}
      {{- end }}
    {{- end }}
  {{- end }}
  {{- $lines = $lines | append $line }}
{{- end }}
{{- $text = delimit $lines "\n" }}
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
