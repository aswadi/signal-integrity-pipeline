import type { DomainName } from "../modules.generated"
import { artifactPath } from "./artifact-path"
import type { ArtifactScope } from "./artifact-scope"
import { jsonBody } from "./json-body"

/** Top-level scope (empty prefix) for one owner; every other scope is derived from it with child() or handTo(). */
export function rootScope(owner: DomainName): ArtifactScope {
  return scope({ owner, prefix: "" })
}

/** Joins a file name onto its scope's prefix and validates the result. */
function scopePath({ prefix, name }: { prefix: string; name: string }): string {
  if (!prefix) return artifactPath(name)
  return artifactPath(`${prefix}/${name}`)
}

/** Builds the scope object; every artifact it creates is stamped with `owner` and has its path validated. */
function scope({
  owner,
  prefix,
}: {
  owner: DomainName
  prefix: string
}): ArtifactScope {
  return {
    owner,
    prefix,
    child: (...segments) =>
      scope({ owner, prefix: [prefix, ...segments].filter(Boolean).join("/") }),
    handTo: (next) => scope({ owner: next, prefix }),
    json: (name, value) => ({
      owner,
      path: scopePath({ prefix, name }),
      body: jsonBody(value),
    }),
    text: (name, body) => ({ owner, path: scopePath({ prefix, name }), body }),
  }
}
