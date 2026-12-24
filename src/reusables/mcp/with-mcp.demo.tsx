import { action, atom, withConnectHook, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import {
  getMCPToolManager,
  withMCP,
  type MCPTool,
  type MCPToolManager,
} from './with-mcp'

const goods = ['tea', 'milk', 'bread']

export default defineDemo({
  hint: 'Press a tool as the agent does. The tools read and change the same cart.',
  usage: `const addToCart = action(({ item }) => {
  cart.set((items) => [...items, item])
}, 'addToCart').extend(
  withMCP({ description: 'Add an item to the cart.', inputSchema }),
)

addToCart.registerMCP()`,
  setup: () => {
    const tools = atom<MCPTool[]>([], 'tools')

    // Shows the tools as buttons, and gives them to the browser if it has WebMCP.
    const toolManager: MCPToolManager = {
      async registerTool(tool, options) {
        tools.set((list) => [...list, tool as unknown as MCPTool])
        options?.signal?.addEventListener('abort', () => {
          tools.set((list) => list.filter(({ name }) => name !== tool.name))
        })
        await getMCPToolManager()?.registerTool(tool, options)
      },
    }

    const cart = atom<string[]>([], 'cart').extend(
      withMCP({
        name: 'read-cart',
        description: 'Read the cart.',
        annotations: { effectHint: 'none' },
        toolManager,
      }),
    )

    const addToCart = action(({ item }: { item: string }) => {
      cart.set((items) => [...items, item])
      return { items: cart().length }
    }, 'addToCart').extend(
      withMCP({
        name: 'add-to-cart',
        description: 'Add an item to the cart.',
        annotations: { effectHint: 'modifies' },
        inputSchema: {
          type: 'object',
          properties: { item: { type: 'string', enum: goods } },
          required: ['item'],
        },
        toolManager,
      }),
    )

    tools.extend(withConnectHook(() => addToCart.registerMCP()))

    const answer = atom('', 'agent.answer')
    const callTool = action(async (tool: MCPTool) => {
      const input =
        tool.name === 'add-to-cart'
          ? { item: goods[cart().length % goods.length] }
          : {}
      const result = await wrap(
        Promise.resolve(
          tool.execute(input, { signal: new AbortController().signal }),
        ),
      )
      answer.set(JSON.stringify(result))
    }, 'agent.callTool')

    const View = reatomComponent(
      () => (
        <div className="demo-stack">
          <div className="demo-row" role="group" aria-label="Agent calls">
            <span>Agent (fake) calls</span>
            {tools().map((tool) => (
              <button
                key={tool.name}
                type="button"
                title={tool.naturalLanguageProperties.description}
                data-primary={
                  tool.naturalLanguageProperties.annotations?.effectHint !==
                    'none' || undefined
                }
                onClick={wrap(() => callTool(tool))}
              >
                {tool.name}
              </button>
            ))}
          </div>
          <dl className="demo-state">
            <dt>
              <code>cart()</code>
            </dt>
            <dd>
              <output>{cart().join(', ') || 'empty'}</output>
            </dd>
            <dt>Agent gets</dt>
            <dd>
              <output>{answer() || 'nothing yet'}</output>
            </dd>
          </dl>
        </div>
      ),
      'MCPView',
    )

    return {
      View,
      trace: [tools, callTool, addToCart, cart, answer],
      source: [
        { text: '{ signal: controller.signal },', target: tools },
        { text: 'return target(input)', target: addToCart },
      ],
    }
  },
})
