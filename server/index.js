import express from 'express'
import {api} from './api.js'
const app=express()
app.use('/api',api)
app.get('/kitchen',(req,res)=>res.redirect('/kitchen.html'))
app.use(express.static('dist'))
app.listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'))
