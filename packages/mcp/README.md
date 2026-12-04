# uicontext-mcp

Lets a coding agent search [UiContext](https://uicontext.com)'s components, blocks and app templates, read each one's API and smallest example, and install it.

```sh
claude mcp add --transport http uicontext https://uicontext.com/mcp
```

Setup for other agents: https://uicontext.com/docs/agents

Tools: `search_pieces`, `get_piece`, `get_app`, `list_categories`, `get_setup`. Everything is answered from an index built with the site, with no network at query time.
