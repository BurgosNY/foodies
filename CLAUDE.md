# Claude Code Rules

## GOLDEN RULE

**ALWAYS read the official API documentation before writing ANY code that calls an external API. No exceptions. No guessing based on patterns from other APIs.**

This means:
1. Before writing code that uses ANY external API, fetch and read the official documentation first
2. Verify every endpoint URL, HTTP method, request format, and response format
3. Check authentication requirements
4. Do not assume based on patterns from other APIs
5. Do not assume based on training data - APIs change

## Verification Checklist

Before writing code that calls an API:
- [ ] Read the official documentation for the specific endpoint
- [ ] Verify the exact URL format
- [ ] Verify the HTTP method
- [ ] Verify request headers and body format
- [ ] Verify response structure
- [ ] Verify authentication requirements
- [ ] Verify error response formats

## Why This Rule Exists

This rule was established after wasting the user's time by:
1. Guessing Google Photos Picker API endpoints based on common REST patterns
2. Guessing response structures without reading the docs
3. Missing authentication requirements for baseUrl downloads
4. Making multiple wrong attempts before finally reading the documentation
