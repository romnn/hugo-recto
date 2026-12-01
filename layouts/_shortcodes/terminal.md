{{- /* The Markdown copy of a captured terminal session is its `console` fence without the escape sequences. */ -}}
{{- partial "recto/terminal.html" (dict "name" (.Get 0) "position" .Position) | replaceRE `\x1b\[[0-9;:]*m` "" }}
