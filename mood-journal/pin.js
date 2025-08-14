/*  tiny helper – SHA-256 hex digest of a string (returns a Promise)  */
async function sha256(str){
  const buf   = new TextEncoder().encode(str);
  const hash  = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(hash)]
          .map(b => b.toString(16).padStart(2,'0'))
          .join('');
}
