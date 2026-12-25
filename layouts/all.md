{{- /* The Markdown copy of a page, for "Copy page", readers that prefer the source, and llms.txt.
       It is the page's own Markdown with the shortcodes expanded by their Markdown variants.
       A copy is read away from the site, so its links must be absolute: the content links with `ref`, the links written
       here use permalinks, and images are made absolute below.
       The title becomes the heading unless the text starts with one of its own, and the home page leads with its hero. */ -}}
{{- $text := trim .RenderShortcodes "\n" }}

{{- /* Outside code fences, each image gets an absolute address (see recto/absolute-images.html), and attributes, such
       as a `{.class}` line under a paragraph or a heading's `{#id}`, are left out, since they only style the page.
       Lines outside fences are gathered into runs, so an image whose description wraps is found whole. */}}
{{- $attributes := `\{\s*(?:[.#]|[\w-]+\s*=)[^{}]*\}` }}
{{- $lines := slice }}
{{- $run := slice }}
{{- /* Within a fence, the pattern of the line that closes it. */}}
{{- $close := "" }}
{{- range split $text "\n" }}
  {{- if $close }}
    {{- if findRE $close . 1 }}{{ $close = "" }}{{ end }}
    {{- $lines = $lines | append . }}
  {{- else }}
    {{- /* A fence may stand in a quote or on a list item's first line. No backtick follows an opening one of backticks,
           which tells it from inline code. It closes with a line of at least as many of its characters, as deep in
           quotes. */}}
    {{- with findRESubmatch "^((?:[\\s>]|[-*+]\\s|\\d+[.)]\\s)*)(?:(`{3,})[^`]*$|(~{3,}))" . 1 }}
      {{- $quotes := strings.Repeat (strings.Count ">" (index . 0 1)) `\s*>` }}
      {{- $close = printf `^%s\s*%s+\s*$` $quotes (or (index . 0 2) (index . 0 3)) }}
      {{- with $run }}{{ $lines = $lines | append (partial "recto/absolute-images.html" (dict "page" $ "text" (delimit . "\n"))) }}{{ end }}
      {{- $run = slice }}
    {{- end }}
    {{- if $close }}
      {{- $lines = $lines | append . }}
    {{- else if not (findRE (printf `^%s\s*$` $attributes) . 1) }}
      {{- $run = $run | append (replaceRE (printf `^(#{1,6}\s.*?)\s*%s\s*$` $attributes) "$1" .) }}
    {{- end }}
  {{- end }}
{{- end }}
{{- with $run }}{{ $lines = $lines | append (partial "recto/absolute-images.html" (dict "page" $ "text" (delimit . "\n"))) }}{{ end }}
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
