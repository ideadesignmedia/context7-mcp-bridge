// ts-check
const { McpClient, McpServer, defineObjectSchema, defineFunctionTool } = require('@ideadesignmedia/open-ai.js')


!(async () => {
    const client = new McpClient({
        transport: 'stdio',
        stdio: {
            command: 'npx',
            args: ['-y', '@upstash/context7-mcp']
        }
    })
    await client.connect()
    const init = await client.initialize({ clientInfo: { name: 'mcp-bridge', version: '1.0.0' } })
    console.log('Connected', init)
    await client.sendInitialized()
    const tools = await client.listTools()
    console.log('Found tools:', tools.length)
    const proxiedTools = []
    for (let i = 0; i < tools.length; i++) {
        const { type, function: fn } = tools[i]
        if (type === 'function') {
            const { name, description, parameters } = fn
            proxiedTools.push({
                handler: (args) => client.callTool(name, args),
                tool: defineFunctionTool({
                    type,
                    function: {
                        name,
                        description,
                        parameters: defineObjectSchema(parameters)
                    }
                })
            })
        }
    }
    const server = new McpServer({
        transports: ['http'],
        port: 9999,
        tools: proxiedTools
    })
    await server.start()
    console.log("Started server on 9999")
})();