// Synqra resolvers return objects or arrays, with no top-level body field.
// Forge may wrap the response with metadata.
export async function invoke<T extends object = object>(name:string, payload?:Record<string,unknown>):Promise<T> {
 const bridge=await import('@forge/bridge');
 const result=await bridge.invoke<Record<string,unknown>,T>(name,payload??{});
 if (!result) throw Error('Missing Forge response.');
 return 'body' in result ? result.body : result;
}
