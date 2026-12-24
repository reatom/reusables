import {
  action,
  atom,
  context,
  sleep,
  withConnectHook,
  wrap,
} from '@reatom/core'
import type { Unsubscribe } from '@reatom/core'
import {
  afterEach,
  describe,
  expect,
  expectTypeOf,
  notify,
  test,
  vi,
} from 'test'
import type { MCPTool, MCPToolExecuteOptions, MCPToolManager } from './with-mcp'
import { getMCPToolManager, withMCP } from './with-mcp'

const callOptions: MCPToolExecuteOptions = {
  signal: new AbortController().signal,
}

// The fake stores heterogeneous tools, like the browser's schema-driven registry.
// A method signature lets it retain each tool's specific input contract.
interface StoredTool extends Omit<MCPTool, 'execute'> {
  execute(input: object, options: MCPToolExecuteOptions): unknown
}

// Follows the `registerTool()` steps of the WebMCP draft.
const createToolManager = () => {
  const tools = new Map<string, StoredTool>()
  const toolManager: MCPToolManager = {
    registerTool(tool, { signal } = {}) {
      if (tools.has(tool.name) || !/^[\w.-]{1,128}$/.test(tool.name)) {
        return Promise.reject(new Error('InvalidStateError'))
      }
      return new Promise((resolve, reject) => {
        signal?.addEventListener('abort', () => {
          tools.delete(tool.name)
          reject(signal.reason)
        })
        tools.set(tool.name, tool)
        setTimeout(resolve)
      })
    },
  }
  return {
    toolManager,
    tools,
    registerToolSpy: vi.spyOn(toolManager, 'registerTool'),
  }
}

describe('withMCP - actions', () => {
  test('registers tool and bridges execution to action', async () => {
    const { toolManager, tools, registerToolSpy } = createToolManager()

    const add = action(
      (left: number, right: number) => left + right,
      'add',
    ).extend(
      withMCP({
        description: 'Add two numbers',
        inputSchema: {
          type: 'object',
          properties: { left: { type: 'number' }, right: { type: 'number' } },
          required: ['left', 'right'],
        },
        toolManager,
        params: ({ left, right }: { left: number; right: number }) => [
          left,
          right,
        ],
      }),
    )

    const unregister = add.registerMCP()
    expect(registerToolSpy).toHaveBeenCalledTimes(1)
    expect(
      await tools.get('add')!.execute({ left: 2, right: 3 }, callOptions),
    ).toBe(5)
    unregister()
    expect(tools.has('add')).toBe(false)
  })

  test('reports a rejected registration and keeps the first tool', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { toolManager, tools } = createToolManager()
    const ping = action(() => 'pong', 'ping').extend(withMCP({ toolManager }))
    const unregister = ping.registerMCP()
    const unregisterDuplicate = ping.registerMCP()
    await vi.waitFor(() =>
      expect(consoleError).toHaveBeenCalledWith(
        'withMCP: tool "ping" is not registered',
        expect.any(Error),
      ),
    )
    unregisterDuplicate()
    expect(tools.has('ping')).toBe(true)
    unregister()
    expect(tools.has('ping')).toBe(false)
    consoleError.mockRestore()
  })

  test('cleanup before the browser confirms the tool is silent', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { toolManager, tools } = createToolManager()
    const ping = action(() => 'pong', 'ping').extend(withMCP({ toolManager }))
    ping.registerMCP()()
    await new Promise((resolve) => setTimeout(resolve))
    expect(tools.size).toBe(0)
    expect(consoleError).not.toHaveBeenCalled()
    consoleError.mockRestore()
  })

  test('cleanup does not hide a duplicate name', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { toolManager } = createToolManager()
    const ping = action(() => 'pong', 'ping').extend(withMCP({ toolManager }))
    const unregister = ping.registerMCP()
    ping.registerMCP()()
    await vi.waitFor(() => expect(consoleError).toHaveBeenCalledTimes(1))
    unregister()
    consoleError.mockRestore()
  })

  test('a running call survives the end of the owner', async () => {
    const { toolManager, tools } = createToolManager()
    const slow = action(async () => {
      await wrap(sleep(20))
      return 'done'
    }, 'slow').extend(withMCP({ toolManager }))
    const route = atom(0, 'route').extend(
      withConnectHook(() => slow.registerMCP()),
    )
    const unsubscribe = route.subscribe()
    notify()
    const call = tools.get('slow')!.execute({}, callOptions)

    unsubscribe()
    notify()

    expect(tools.size).toBe(0)
    expect(await wrap(call)).toBe('done')
  })

  test('default name has only allowed characters', () => {
    const { toolManager, tools } = createToolManager()
    const ping = action(() => 'pong', 'list#1.ping it').extend(
      withMCP({ toolManager }),
    )
    const unregister = ping.registerMCP()
    expect([...tools.keys()]).toEqual(['list_1.ping_it'])
    unregister()
  })

  test('always passes the schemas that the browser requires', () => {
    const { toolManager, tools } = createToolManager()
    const ping = action(() => 'pong', 'ping').extend(withMCP({ toolManager }))
    const unregister = ping.registerMCP()
    expect(tools.get('ping')!.naturalLanguageProperties).toMatchObject({
      inputSchema: { type: 'object' },
      outputSchema: {},
    })
    unregister()
  })

  test('autoRegister registers immediately on extend', () => {
    const { toolManager, registerToolSpy } = createToolManager()
    action(() => 'pong', 'ping').extend(
      withMCP({ autoRegister: true, toolManager }),
    )
    expect(registerToolSpy).toHaveBeenCalledTimes(1)
  })

  test('returns noop unsubscribe when no toolManager available', () => {
    const ping = action(() => 'pong', 'ping').extend(withMCP({}))
    expect(() => ping.registerMCP()()).not.toThrow()
  })

  test('default params forward input as first argument', async () => {
    const { toolManager, tools } = createToolManager()
    const echo = action((input: { text: string }) => input.text, 'echo').extend(
      withMCP({ toolManager }),
    )
    const unregister = echo.registerMCP()
    expect(
      await tools.get('echo')!.execute({ text: 'hello' }, callOptions),
    ).toBe('hello')
    unregister()
  })

  test('register-time toolManager overrides extension-time one', async () => {
    const { toolManager, tools } = createToolManager()
    const ping = action(() => 'pong', 'ping').extend(withMCP({}))
    const unregister = ping.registerMCP({ toolManager })
    expect(await tools.get('ping')!.execute({}, callOptions)).toBe('pong')
    unregister()
  })

  test('generates meaningful default description', () => {
    const { toolManager, tools } = createToolManager()
    const doSome = action(() => 'ok', 'doSome').extend(withMCP({ toolManager }))
    const unregister = doSome.registerMCP()
    expect(tools.get('doSome')?.naturalLanguageProperties.description).toBe(
      'Use this tool to interact with "doSome".',
    )
    unregister()
  })

  test('annotations are forwarded to registerTool', () => {
    const { toolManager, registerToolSpy } = createToolManager()
    const ping = action(() => 'pong', 'ping').extend(
      withMCP({ toolManager, annotations: { effectHint: 'none' } }),
    )
    const unregister = ping.registerMCP()
    expect(registerToolSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        naturalLanguageProperties: expect.objectContaining({
          annotations: { effectHint: 'none' },
        }),
      }),
      { signal: expect.any(AbortSignal) },
    )
    unregister()
  })

  test('the signal of a call is passed to the params mapper', async () => {
    const { toolManager, tools } = createToolManager()
    let capturedSignal: AbortSignal | undefined
    const ping = action(() => 'pong', 'ping').extend(
      withMCP({
        toolManager,
        params: (
          _input: Record<string, unknown>,
          { signal }: MCPToolExecuteOptions,
        ) => {
          capturedSignal = signal
          return []
        },
      }),
    )
    const unregister = ping.registerMCP()
    await tools.get('ping')!.execute({}, callOptions)
    expect(capturedSignal).toBe(callOptions.signal)
    unregister()
  })
})

describe('withMCP - atoms', () => {
  test('registers tool on first initialization and reads current state', async () => {
    const { toolManager, tools, registerToolSpy } = createToolManager()
    const user = atom({ id: 'u1', role: 'admin' }, 'user').extend(
      withMCP({ toolManager, annotations: { effectHint: 'none' } }),
    )
    // withInitHook fires asynchronously after the first atom access
    user()
    await Promise.resolve()
    expect(registerToolSpy).toHaveBeenCalledTimes(1)
    expect(await tools.get('user')!.execute({}, callOptions)).toEqual({
      id: 'u1',
      role: 'admin',
    })
  })

  test('reads the context that initialized the atom last', async () => {
    const { toolManager, tools } = createToolManager()
    const counter = atom(0, 'counter').extend(withMCP({ toolManager }))
    context.start(() => {
      counter.set(1)
      notify()
    })
    context.start(() => {
      counter.set(2)
      notify()
    })

    expect(tools.get('counter')!.execute({}, callOptions)).toBe(2)
  })

  test('generates meaningful default description', async () => {
    const { toolManager, tools } = createToolManager()
    const stateAtom = atom({ ok: true }, 'stateAtom').extend(
      withMCP({ toolManager }),
    )
    stateAtom()
    await Promise.resolve()
    expect(tools.get('stateAtom')?.naturalLanguageProperties.description).toBe(
      'Use this tool to interact with "stateAtom".',
    )
  })

  test('annotations are forwarded to registerTool', async () => {
    const { toolManager, registerToolSpy } = createToolManager()
    const flagAtom = atom(true, 'flagAtom').extend(
      withMCP({ toolManager, annotations: { effectHint: 'none' } }),
    )
    flagAtom()
    await Promise.resolve()
    expect(registerToolSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        naturalLanguageProperties: expect.objectContaining({
          annotations: { effectHint: 'none' },
        }),
      }),
      { signal: expect.any(AbortSignal) },
    )
  })

  test('skips registration silently when no toolManager available', async () => {
    const noop = atom(0, 'noop').extend(withMCP({}))
    expect(() => {
      noop()
    }).not.toThrow()
    await Promise.resolve()
  })

  test('params is ignored - always reads state via target()', async () => {
    const { toolManager, tools } = createToolManager()
    const counter = atom(42, 'counter').extend(
      withMCP({
        toolManager,
        // params provided but must be ignored for atoms
        params: () => {
          throw new Error('Atom params must not run')
        },
      }),
    )
    counter()
    await Promise.resolve()
    expect(await tools.get('counter')!.execute({}, callOptions)).toBe(42)
  })
})

describe('withMCP - getMCPToolManager', () => {
  // A browser does not allow a stub of `document` itself.
  const stubModelContext = (modelContext: unknown) => {
    if (typeof document === 'undefined') {
      vi.stubGlobal('document', { modelContext })
    } else {
      Object.defineProperty(document, 'modelContext', {
        configurable: true,
        value: modelContext,
      })
    }
  }

  afterEach(() => {
    if (typeof document !== 'undefined') {
      Reflect.deleteProperty(document, 'modelContext')
    }
    vi.unstubAllGlobals()
  })

  test('returns undefined without WebMCP', () => {
    vi.stubGlobal('toolManager', undefined)
    stubModelContext(undefined)
    expect(getMCPToolManager()).toBeUndefined()
  })

  test('prefers window.toolManager', () => {
    const { toolManager } = createToolManager()
    vi.stubGlobal('toolManager', toolManager)
    stubModelContext({ registerTool: vi.fn() })
    expect(getMCPToolManager()).toBe(toolManager)
  })

  test('converts the tool for document.modelContext', () => {
    const registerTool = vi.fn(async () => {})
    vi.stubGlobal('toolManager', undefined)
    stubModelContext({ registerTool })
    const pay = action(() => 'paid', 'pay').extend(
      withMCP({
        title: 'Pay',
        description: 'Pay for the cart.',
        annotations: {
          effectHint: 'consequential',
          outputTrustHint: 'untrusted',
        },
      }),
    )
    const unregister = pay.registerMCP()
    expect(registerTool).toHaveBeenCalledWith(
      {
        name: 'pay',
        title: 'Pay',
        description: 'Pay for the cart.',
        inputSchema: { type: 'object' },
        outputSchema: {},
        execute: expect.any(Function),
        annotations: {
          readOnlyHint: false,
          consequentialHint: true,
          untrustedContentHint: true,
          debugging: false,
        },
      },
      { signal: expect.any(AbortSignal) },
    )
    unregister()
  })
})

describe('withMCP - types', () => {
  test('action type exposes registerMCP', () => {
    const addToCard = action(
      (input: { goodsId: string; quantity: number }) => input.quantity,
      'addToCard',
    ).extend(withMCP({}))
    expectTypeOf(addToCard).toHaveProperty('registerMCP')
    expectTypeOf(addToCard.registerMCP).returns.toEqualTypeOf<Unsubscribe>()
  })

  test('atom type does not expose registerMCP', () => {
    const searchAtom = atom('', 'searchAtom').extend(withMCP({}))
    type HasRegisterMCP = 'registerMCP' extends keyof typeof searchAtom
      ? true
      : false
    expectTypeOf<HasRegisterMCP>().toEqualTypeOf<false>()
    // @ts-expect-error registerMCP exists only on action targets
    ;() => searchAtom.registerMCP()
  })
})
