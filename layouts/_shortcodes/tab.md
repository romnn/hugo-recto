{{- /* The Markdown copy of a tab is its label in bold over its body. */ -}}
**{{ .Get "label" | default (.Get "name") }}**

{{ trim .Inner "\n" }}
