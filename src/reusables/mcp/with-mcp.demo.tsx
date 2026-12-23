import { action, atom, noop, withConnectHook, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import { defineDemo } from '../../site/demo'
import {
  withMCP,
  type MCPModelContext,
  type MCPModelContextTool,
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
    const tools = atom<MCPModelContextTool[]>([], 'tools')

    // `navigator.modelContext` of a browser with an agent.
    const modelContext: MCPModelContext = {
      provideContext: noop,
      registerTool: (tool) =>
        void tools.set((list) => [
          ...list,
          tool as unknown as MCPModelContextTool,
        ]),
      unregisterTool: (name) =>
        void tools.set((list) => list.filter((tool) => tool.name !== name)),
    }

    const cart = atom<string[]>([], 'cart').extend(
      withMCP({
        name: 'read-cart',
        description: 'Read the cart.',
        annotations: { readOnlyHint: true },
        modelContext,
      }),
    )

    const addToCart = action(({ item }: { item: string }) => {
      cart.set((items) => [...items, item])
      return { items: cart().length }
    }, 'addToCart').extend(
      withMCP({
        name: 'add-to-cart',
        description: 'Add an item to the cart.',
        inputSchema: {
          type: 'object',
          properties: { item: { type: 'string', enum: goods } },
          required: ['item'],
        },
        modelContext,
      }),
    )

    tools.extend(withConnectHook(() => addToCart.registerMCP()))

    const answer = atom('', 'agent.answer')
    const callTool = action(async (tool: MCPModelContextTool) => {
      const input = tool.inputSchema
        ? { item: goods[cart().length % goods.length] }
        : {}
      const result = await wrap(
        Promise.resolve(
          tool.execute(input, {
            requestUserInteraction: async (callback) => callback(),
          }),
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
                title={tool.description}
                data-primary={!tool.annotations?.readOnlyHint || undefined}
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

    const Row = reatomComponent(() => {
      const tool = tools().find(({ name }) => name === 'add-to-cart')
      return (
        <div className="demo-row">
          <button
            type="button"
            disabled={!tool}
            onClick={wrap(() => tool && callTool(tool))}
          >
            Agent (fake) adds
          </button>
          <output>{cart().length} in cart</output>
        </div>
      )
    }, 'MCPRow')

    return {
      View,
      Row,
      trace: [tools, callTool, addToCart, cart, answer],
      source: [
        { text: 'registrationModelContext.registerTool({', target: tools },
        { text: 'return target(input)', target: addToCart },
      ],
    }
  },
})
