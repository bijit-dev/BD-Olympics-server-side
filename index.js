require('dotenv').config()
const express = require('express')
const cors = require('cors');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const admin = require("firebase-admin");

const app = express();
const port = process.env.PORT || 3000;
// const serviceAccount = require("./serviceAccountKey.json");


const decoded = Buffer.from(process.env.FB_SERVICE_KEY, 'base64').toString('utf8')
const serviceAccount = JSON.parse(decoded);

// Middleware 
app.use(cors());
app.use(express.json());



const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.ict2m8x.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});


const verifyFireBaseToken = async (req, res, next) => {
    const authHeader = req.headers?.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).send({ message: 'unauthorized access' })
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = await admin.auth().verifyIdToken(token);
        console.log('decoded token', decoded);
        req.decoded = decoded;
        next();
    }
    catch (error) {
        return res.status(401).send({ message: 'unauthorized access' })
        }
    }

    async function run() {
        try {
            // Connect the client to the server	(optional starting in v4.7)

            const athleticEvent = client.db('athletichubDb').collection('events');
            const bookingCollection = client.db('athletichubDb').collection('booking');

            // get all events
            app.get('/events', async (req, res) => {
                const result = await athleticEvent.find().toArray();
                res.send(result);
            });

            // get manageEvents
            app.get('/manage-events',verifyFireBaseToken, async (req, res) => {
                const email = req?.query?.email;                
                if (email !== req?.decoded?.email) {
                    return res.status(403).send({ message: 'forbidden access' })
                }

                const query = {
                    creatorEmail: email
                }
                const result = await athleticEvent.find(query).toArray();
                res.send(result);
            });


            // create event
            app.post('/create-event', async (req, res) => {
                const newEvent = req.body;
                const result = await athleticEvent.insertOne(newEvent);
                res.status(201).send(result);
            })

            // Event Details api
            app.get('/event/:id', async (req, res) => {
                const id = req.params.id;
                const query = { _id: new ObjectId(id) }
                const result = await athleticEvent.findOne(query);
                res.send(result)
            });

            // update event
            app.put('/event/:id', async (req, res) => {
                const id = req.params.id;
                const filter = { _id: new ObjectId(id) }
                const options = { upsert: true };
                const updatedEvent = req.body;
                const updatedDoc = {
                    $set: updatedEvent
                }
                const result = await athleticEvent.updateOne(filter, updatedDoc, options);
                res.send(result);
            })

            // delete event
            app.delete('/event/:id', async (req, res) => {
                const id = req.params.id;
                const query = { _id: new ObjectId(id) }
                const result = await athleticEvent.deleteOne(query);
                res.send(result);
            })


            // booking events
            app.post('/booking', async (req, res) => {
                const newBooking = req.body;
                const result = await bookingCollection.insertOne(newBooking);
                res.status(201).send(result);
            })

            // get booking data
            app.get('/booking', async (req, res) => {
                const result = await bookingCollection.find().toArray();
                res.send(result);
            })

            // delete data
            app.delete('/booking/:id', async (req, res) => {
                const id = req.params.id;
                const query = { _id: new ObjectId(id) }
                const result = await bookingCollection.deleteOne(query);
                res.send(result);
            })
            
            // Send a ping to confirm a successful connection
            // await client.db("admin").command({ ping: 1 });
            // console.log("Pinged your deployment. You successfully connected to MongoDB!");
        } finally {
            // Ensures that the client will close when you finish/error
            // await client.close();
        }
    }
    run().catch(console.dir);


    app.get('/', (req, res) => {
        res.send('Hello World!')
    })

    app.listen(port, () => {
        console.log(`Example app listening on port http://localhost:${port}/`)
    })