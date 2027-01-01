import career from '../src/career.mjs'
import professional from '../src/professional.mjs'
process.stdout.write(JSON.stringify({...career,...professional}))
