# AI Notes

## AI assistants used
- **OpenCode (Big Pickle model)** — the main assistant used in the coding environment to plan, generate, and review the solution.
- No other AI assistants were used for this submission.

## 2–3 key prompts (verbatim)
1. `нужно сделать тестовое задание - небольшое веб приложения по этим пунктам, если есть уточняющие моменда задай мне вопрос. ... (full task text with sections 1–6 pasted)`
2. `Запиши то, о чём мы договорились, в два файла в папке проекта. SPEC.md — что должно получиться: что умеет приложение, какие есть ограничения и по каким признакам мы поймём, что каждая функция готова. PLAN.md — в каком порядке ты это делаешь: список задач, какая от какой зависит и как проверяется каждая. Отдельно отметь задачи, которые не зависят друг от друга.`
3. `1. язык интерфейса английский 2. достаточно олного направления. 3. ок. 4. ок. 5. делай в папке C:\Users\Mari\Desktop\work\stock-monitor-de7 6. что значит подготовить всё для публикации?` (followed by: `ок переходи к реализации`)

## One case where AI was wrong / needed correction (and how I noticed and fixed it)
- **Issue:** While creating the CSS file via a PowerShell command, I tried to append the second half of the stylesheet using `Add-Content -FilePath ...` piped in a way that PowerShell parsed incorrectly (and a later `Set-Content -FilePath ...` attempt also failed because of how the command was passed). The command exited with a parameter binding error, so the stylesheet was left incomplete (only the first part was written).
- **How I noticed:** The terminal showed a PowerShell error (`NamedParameterNotFound` / parser error) and a non-zero exit code. I also checked the file length and the tail of `styles.css` to confirm it ended mid-file.
- **How I fixed it:** I re-ran the append using a small Node.js one-liner (`fs.appendFileSync`) to reliably append the remaining CSS. After that I verified the final file size and that it ended with the expected closing media-query block.

## What I did and verified without AI
- **Reviewed the task requirements against the result:** confirmed the page includes the required columns, the reorder rule (`Discontinued == false` and `UnitsInStock <= ReorderLevel`), the summary metrics (count, reorder count, stock value with 2 decimals), filter/search/sort behavior, loading/error states, and the 375px responsive requirement.
- **Verified the data source manually:** checked the Northwind OData v4 endpoint response structure (confirmed `value[]`, product fields, and that `$expand=Category($select=CategoryName),Supplier($select=CompanyName)` returns `Category.CategoryName` and `Supplier.CompanyName`).
- **Checked the SQL logic manually:** reviewed each query against the stated conditions (Discontinued 0/1 semantics, `> 20` and `ORDER BY ... DESC`, `Seafood` category join, reorder condition with both category and supplier joins).
- **Sanity-checked the code by inspection:** ensured `async/await` is used for loading, the `Product` class owns `needsReorder()` and `stockValue`, and the table/summary calculations use those members. Also confirmed all resource paths are relative for GitHub Pages hosting.
- **Recommended manual smoke test (for the owner):** open `index.html` via a local static server (or GitHub Pages), verify the table loads 77 products, try category filter + search + sorting, and simulate an offline/network error to see the error message.
