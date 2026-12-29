import express from 'express'
import {api} from '../server/api.js'

import {charge} from '../server/http/budget.js'
const app=express()
app.use((req,res,next)=>{req.charge=charge;next()})
app.use('/api',api)
export default app
