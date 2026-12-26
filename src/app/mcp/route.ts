import { createMcpHandler } from "@modelcontextprotocol/server";
import { createMcpServer } from "@/server/mcp";

function handle(request: Request): Promise<Response> {
  return createMcpHandler(() => createMcpServer(request)).fetch(request);
}

export { handle as DELETE, handle as GET, handle as POST };
