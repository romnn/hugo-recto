{{- /* The Markdown copy of a card is its title as a heading over its body. */ -}}
### {{ .Get "title" }}

{{ trim .Inner "\n" }}
