# uicontext-mcp

Lets a coding agent search [UiContext](https://uicontext.com)'s components, blocks and app templates, read each one's API and smallest example, and install it.

```sh
claude mcp add uicontext -- npx -y uicontext-mcp
```

Other agents take the same command, or the remote server at `https://uicontext.com/mcp`. Setup for each: https://uicontext.com/docs/agents

Tools: `search_pieces`, `get_piece`, `get_app`, `list_categories`, `get_setup`. Everything is answered from an index shipped in the package, with no network.
