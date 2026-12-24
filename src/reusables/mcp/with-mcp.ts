import type {
  Action,
  AtomLike,
  OverloadParameters,
  Unsubscribe,
} from '@reatom/core'
import {
  abortVar,
  isAbort,
  isAction,
  isObject,
  noop,
  ReatomError,
  withInitHook,
  wrap,
} from '@reatom/core'

/** Hints for an agent. The browser treats a missing hint as `'unknown'`. */
export interface MCPToolAnnotations {
  /**
   * `'none'` only reads, `'modifies'` is easy to undo, `'consequential'` is
   * significant or cannot be undone.
   */
  effectHint?: 'unknown' | 'none' | 'modifies' | 'consequential'
  /** Whether the tool output can contain data that you do not trust. */
  outputTrustHint?: 'unknown' | 'trusted' | 'untrusted'
  audienceHint?: 'unknown' | 'user' | 'developer'
}

/** Second argument of a tool `execute` callback. */
export interface MCPToolExecuteOptions {
  /** Aborted when the agent or the user cancels this call. */
  signal: AbortSignal
}

export interface MCPNaturalLanguageProperties {
  title?: string
  description: string
  inputSchema: object
  outputSchema: object
  annotations?: MCPToolAnnotations
}

export interface MCPTool<
  Input extends object = Record<string, unknown>,
  Payload = unknown,
> {
  name: string
  /** The browser shows only tools with these properties to its agent. */
  naturalLanguageProperties: MCPNaturalLanguageProperties
  execute: (
    input: Input,
    options: MCPToolExecuteOptions,
  ) => Payload | Promise<Payload>
}

export interface MCPRegisterToolOptions {
  /** Unregisters the tool when aborted. */
  signal?: AbortSignal
}

/**
 * The part of the WebMCP `ToolManager` interface that `withMCP` uses.
 *
 * @see https://webmachinelearning.github.io/webmcp/
 */
export interface MCPToolManager {
  registerTool<
    Input extends object = Record<string, unknown>,
    Payload = unknown,
  >(
    tool: MCPTool<Input, Payload>,
    options?: MCPRegisterToolOptions,
  ): Promise<void>
}

/**
 * Configuration for `withMCP`.
 *
 * @template Target - Atom or action being exposed as a WebMCP tool
 * @template Input - Tool input object expected from an agent
 */
export interface WithMCPOptions<
  Target extends AtomLike,
  Input extends object = Record<string, unknown>,
> {
  /**
   * Tool name: 1 to 128 ASCII letters, digits, `_`, `-` or `.`.
   *
   * Defaults to the target name, with `_` in place of other characters.
   */
  name?: string
  /** Label for the browser UI. */
  title?: string
  /**
   * Optional natural language description for agent planning.
   *
   * Defaults to a generated generic description with the target name.
   */
  description?: string
  /**
   * Optional JSON Schema for the tool input.
   *
   * Agents rely on this schema to build valid calls, choose appropriate tools,
   * and reduce malformed arguments. In practice, this is one of the most
   * important fields for predictable tool execution.
   *
   * Defaults to an object with any properties for actions, and to an object
   * with no properties for atoms.
   */
  inputSchema?: object
  /**
   * Optional JSON Schema for the tool result. Agents may reject a result that
   * does not match it.
   *
   * Defaults to `{}`, which allows any result.
   */
  outputSchema?: object
  annotations?: MCPToolAnnotations
  /**
   * Optional static `toolManager` override.
   *
   * When omitted, registration uses `getMCPToolManager()`.
   */
  toolManager?: MCPToolManager
  /**
   * Whether to register the action tool immediately during extension
   * application.
   *
   * Default is `false`. This option applies to actions only.
   */
  autoRegister?: boolean
  /**
   * Optional input-to-target args mapper. Applies to actions only.
   *
   * Defaults to calling the action with `input` as the first argument. Use this
   * to remap a tool input object to multi-argument actions. Ignored for atoms,
   * which always read current state via `target()`.
   */
  params?: (
    input: Input,
    options: MCPToolExecuteOptions,
    target: Target,
  ) => OverloadParameters<Target>
}

export interface RegisterMCPOptions {
  toolManager?: MCPToolManager
}

/** Extension methods added by `withMCP` on actions. */
export interface MCPExt {
  /**
   * Register a WebMCP tool for this action and return a cleanup callback.
   *
   * The browser registers tools asynchronously. When it rejects a tool, for
   * example because the name is already registered, the error goes to
   * `console.error`.
   */
  registerMCP: (options?: RegisterMCPOptions) => Unsubscribe
}

export interface WithMCPExt<Target extends AtomLike = AtomLike> {
  <T extends Target>(target: T): T extends Action ? MCPExt : T
}

const hasRegisterTool = (
  candidate: unknown,
): candidate is { registerTool: (...args: any[]) => unknown } =>
  isObject(candidate) &&
  typeof Reflect.get(candidate, 'registerTool') === 'function'

/**
 * Adapts `document.modelContext`, the API before `ToolManager`, which takes a
 * flat tool with boolean hints.
 */
const fromModelContext = (modelContext: {
  registerTool: (...args: any[]) => unknown
}): MCPToolManager => ({
  async registerTool({ name, naturalLanguageProperties, execute }, options) {
    const { annotations, ...properties } = naturalLanguageProperties
    await modelContext.registerTool(
      {
        name,
        ...properties,
        execute,
        annotations: annotations && {
          readOnlyHint: annotations.effectHint === 'none',
          consequentialHint: annotations.effectHint === 'consequential',
          untrustedContentHint: annotations.outputTrustHint === 'untrusted',
          debugging: annotations.audienceHint === 'developer',
        },
      },
      options,
    )
  },
})

/**
 * Returns `window.toolManager`, or an adapter over `document.modelContext` in
 * browsers that have only the previous WebMCP API.
 *
 * @see https://webmachinelearning.github.io/webmcp/
 */
export const getMCPToolManager = (): undefined | MCPToolManager => {
  const toolManager: unknown = Reflect.get(globalThis, 'toolManager')
  if (hasRegisterTool(toolManager)) return toolManager as MCPToolManager

  if (typeof document === 'undefined') return undefined
  const modelContext: unknown = Reflect.get(document, 'modelContext')
  return hasRegisterTool(modelContext)
    ? fromModelContext(modelContext)
    : undefined
}

const getDefaultName = (target: AtomLike): string =>
  target.name.replace(/[^\w.-]/g, '_').slice(0, 128)

const DEFAULT_DESCRIPTION_PREFIX = 'Use this tool to interact with'
const getDefaultDescription = (target: AtomLike): string =>
  `${DEFAULT_DESCRIPTION_PREFIX} "${target.name}".`

/**
 * Extend atoms and actions with WebMCP tool registration.
 *
 * This extension registers Reatom entities with `window.toolManager` of the
 * [WebMCP draft](https://webmachinelearning.github.io/webmcp/) so browser AI
 * agents can invoke application behavior through typed tools.
 *
 * ## Actions
 *
 * Actions represent **executable behavior**. The extension adds a
 * `registerMCP()` method that registers the tool and returns a cleanup
 * function. Call `registerMCP` at the appropriate scope of the app:
 *
 * - Runtime: in the root route or layout
 * - Tests: at test start, clean up with the returned unsubscribe
 *
 * By default the input object is forwarded as the first argument. Use `params`
 * to remap it.
 *
 * ## Atoms
 *
 * Atoms represent **readable state snapshots**. No `registerMCP` method is
 * added; instead the tool is registered automatically when the atom is first
 * initialized (via `withInitHook`). This registration is page-level — there is
 * no teardown path because `withInitHook` does not provide a cleanup
 * mechanism.
 *
 * ## Reactive context
 *
 * Tool callbacks are wrapped at registration time with Reatom's `wrap`, so
 * agent calls run inside the reactive context captured at registration scope.
 *
 * @example
 *   // Marketplace: goods list atom with explicit MCP options.
 *   const goodsAtom = atom(
 *     [{ id: 'sku-1', title: 'Laptop', price: 1200 }],
 *     'marketplace.goods',
 *   ).extend(
 *     withMCP({
 *       name: 'list-goods',
 *       description: 'List currently available goods in the marketplace.',
 *       annotations: { effectHint: 'none' },
 *     }),
 *   )
 *   // Registered automatically on first read.
 *   goodsAtom()
 *
 * @example
 *   // Marketplace: search query atom with no explicit options.
 *   const searchAtom = atom('', 'marketplace.search').extend(withMCP({}))
 *   // Registered automatically on first read.
 *   searchAtom()
 *
 * @example
 *   // Marketplace: addToCard action with description and inputSchema.
 *   const cartAtom = atom<Array<{ goodsId: string; quantity: number }>>(
 *     [],
 *     'cart',
 *   )
 *   const addToCard = action(
 *     (input: { goodsId: string; quantity: number }) => {
 *       cartAtom.set((state) => [...state, input])
 *       return { ok: true }
 *     },
 *     'addToCard',
 *   ).extend(
 *     withMCP({
 *       description: 'Add a goods item to the shopping cart.',
 *       inputSchema: {
 *         type: 'object',
 *         properties: {
 *           goodsId: { type: 'string' },
 *           quantity: { type: 'number', minimum: 1 },
 *         },
 *         required: ['goodsId', 'quantity'],
 *       },
 *     }),
 *   )
 *
 *   // Register in root layout / route:
 *   const unregister = addToCard.registerMCP()
 *   // Cleanup on unmount:
 *   unregister()
 *
 * @see https://webmachinelearning.github.io/webmcp/
 */
export function withMCP<
  Target extends AtomLike = AtomLike,
  Input extends object = Record<string, unknown>,
>(options: WithMCPOptions<Target, Input>): WithMCPExt<Target> {
  return extend

  function extend<T extends Target>(target: T): T extends Action ? MCPExt : T
  function extend(target: Target): MCPExt | Target {
    const {
      name = getDefaultName(target),
      title,
      description = getDefaultDescription(target),
      inputSchema = isAction(target)
        ? { type: 'object' }
        : { type: 'object', properties: {}, additionalProperties: false },
      outputSchema = {},
      annotations,
      toolManager,
      autoRegister = false,
      params,
    } = options

    if (typeof description !== 'string') {
      throw new ReatomError('withMCP: `description` should be a string')
    }

    if (params !== undefined && typeof params !== 'function') {
      throw new ReatomError('withMCP: `params` should be a function')
    }

    const registerTool = (manager: MCPToolManager): Unsubscribe => {
      const controller = new AbortController()

      const execute = wrap((input: Input, options: MCPToolExecuteOptions) => {
        if (!isAction(target)) return target()
        // `spawn`: a cleanup removes the tool but does not stop a running call.
        return abortVar.spawn(() =>
          params ? target(...params(input, options, target)) : target(input),
        )
      })

      manager
        .registerTool(
          {
            name,
            naturalLanguageProperties: {
              title,
              description,
              inputSchema,
              outputSchema,
              annotations,
            },
            execute,
          } satisfies MCPTool<Input, Awaited<ReturnType<Target>>>,
          { signal: controller.signal },
        )
        .catch((error: unknown) => {
          // Cleanup before the browser confirms the tool also rejects.
          if (controller.signal.aborted && isAbort(error)) return
          console.error(`withMCP: tool "${name}" is not registered`, error)
        })

      return () => controller.abort()
    }

    if (isAction(target)) {
      const registerMCP = (
        registrationOptions: RegisterMCPOptions = {},
      ): Unsubscribe => {
        const manager =
          registrationOptions.toolManager ?? toolManager ?? getMCPToolManager()
        return manager ? registerTool(manager) : noop
      }

      if (autoRegister) registerMCP()

      return { registerMCP }
    }

    let unregister: Unsubscribe = noop
    return target.extend(
      withInitHook(() => {
        // Another context, for example after `context.reset()`: the tool must
        // not read the state of the old one.
        unregister()
        const manager = toolManager ?? getMCPToolManager()
        unregister = manager ? registerTool(manager) : noop
      }),
    )
  }
}
