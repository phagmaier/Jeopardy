1. In the project folder, run `pnpm exec cf auth login` and approve it in the browser.
2. Create the file `online/host.local` with one line, using your own password: a few unrelated words, without `$` or quotes.
   ```
   HOST_PASSWORD="your password here"
   ```
3. Run `pnpm deploy:online --secrets-file host.local`. It prints your game's address, ending in `workers.dev`.

After that, updating the game is just `pnpm deploy:online`.


