# Git guide for the coding agent

How to help the student share their work in a pull request (PR) and sort out commits the agent made. The student can follow it too.

The student may be on Windows (PowerShell) or a Mac; every command here works on both.

The course uses `git checkout` to change branches, never `git switch`, so use `git checkout` too.

## How the course uses branches

The student's own `main` holds their build for the whole course. Each change gets a branch of its own, such as `mvp` on Week 1 Day 3, which they merge into `main` at Deploy and then delete.

## If the agent has committed

The course leaves commits to the student: at the end of each stage they run `git add .` and `git commit -m` with the message on the slide. An agent sometimes commits as it goes anyway, for example after each phase of `docs/plan.md`. Nothing is lost when it does.

1. If `git commit` says "nothing to commit, working tree clean", the agent has already committed everything. `git log --oneline` shows its commits, newest first.
2. `git branch` marks the current branch with `*`. Check that it's the stage's branch, such as `mvp`, and not `main`.
3. Keep the commits and carry on. If `git status` still shows changes, commit them with the slide's message.

For one commit per stage, as on the slides, combine the agent's commits before merging. In `git log --oneline`, find the last commit from before the stage, and use its hash:

```
git reset --soft <hash>
git add .
git commit -m "Build: the MVP"
```

`--soft` keeps every change and replaces only the commits. Do this only with commits that haven't been pushed.

If the commits landed on `main` because the branch wasn't made first, move them onto the branch. With `git status` clean, and `<hash>` the last commit from before the stage:

```
git branch mvp
git reset --hard <hash>
git checkout mvp
```

`git branch mvp` keeps the agent's commits on `mvp`, and `git reset --hard` moves `main` back to where it was before the stage.

