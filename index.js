const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const app = express();
dotenv.config()
app.use(express.json());
const port = process.env.PORT || 3000;
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
app.use(cookieParser());
app.use(cors({
    origin: ['http://localhost:5173'],  // client side URl. Add the new URL after deployment
    credentials: true // If using cookies
}));
const verifyToken = (req, res, next) => {   // verifying the jwt token
    const token = req?.cookies?.token;
    if (!token) return res.status(401).send('No token found');

    jwt.verify(token, process.env.JWT_ACCESS_SECRET, (err, decoded) => {
        if (err) return res.status(401).send('Invalid token');
        req.user = decoded;
        next();
    });
};



// mongoDB: connecting mongoDB
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@userhandling.g6xehje.mongodb.net/?retryWrites=true&w=majority&appName=userHandling`;
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});
async function run() {
    try {
        await client.connect();
        console.log("Connected to MongoDB");
    } catch (err) {
        console.error("MongoDB connection failed:", err);
    }
}
run();

app.get('/', (req, res) => {    // cheking root route
    res.send('Hello from serverSide!')
})

/******************************/
/***** handling JWT token *****/
/******************************/
app.post('/jwt', async (req, res) => {
    try {
        const data = req.body;
        const secret = process.env.JWT_ACCESS_SECRET;
        const option1 = {
            expiresIn: '4h'
        }
        const option2 = {
            httpOnly: true,
            secure: false
        }
        const token = jwt.sign(data, secret, option1);  // generating jwt token
        res.cookie('token', token, option2);    // storing the token into httponly cookie
        res.send({ success: true });
    }
    catch (error) {
        res.status(500).send({ error: 'server failed' });
    }
})



/******************************/
/******* handling Data ********/
/******************************/
let myCollection = client.db("playersDB").collection("AllPlayers");

// post(insert) one
app.post('/addplayer', async (req, res) => {
    try {
        const player = req.body;
        const result = await myCollection.insertOne(player);
        res.send(result);
    } catch (err) {
        res.status(500).send({ error: 'Server error' });
    }
})
// get(find) all
app.get('/players', verifyToken, async (req, res) => {
    try {
        const result = await myCollection.find().toArray();
        res.send(result);
    } catch (err) {
        res.status(500).send({ error: 'Server error' });
    }
})
// get(find) one
app.get('/players/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const result = await myCollection.findOne(query);
        res.send(result);
    } catch (err) {
        res.status(500).send({ error: 'Server error' });
    }
})
// delete one
app.delete('/players/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const query = { _id: new ObjectId(id) }
        const result = await myCollection.deleteOne(query);
        res.send(result);
    } catch (err) {
        res.status(500).send({ error: 'Server error' });
    }
})
// put(update) one
app.put('/players/:id', async (req, res) => {
    try {
        const player = req.body;
        const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const updatedData = {
            $set: {
                name: player.name,
                jurcy: player.jurcy,
                position: player.position,
            }
        }
        const options = { upsert: true }; // inert the updatedData if no data match with the query
        const result = await myCollection.updateOne(query, updatedData, options);
        res.send(result);
    } catch (err) {
        res.status(500).send({ error: 'Server error' });
    }
})


/******************************/
/* handling users information */
/******************************/
let myCollection1 = client.db("playersDB").collection("users");

// get(find) one
app.get('/users/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const query = { _id: id };
        const result = await myCollection1.findOne(query);
        if (!result) { // if the user is not exist return 404
            return res.status(404).send({ message: 'User not found' });
        }
        res.send(result);
    } catch (err) {
        res.status(500).send({ error: 'Server error' });
    }
})

// post(insert) one
app.post('/addUser', async (req, res) => {
    try {
        const user = req.body;
        const result = await myCollection1.insertOne(user);
        res.send(result);
    } catch (err) {
        res.status(500).send({ error: 'Server error' });
    }
})

// patch(update) one
app.patch('/users/:id', async (req, res) => {
    try {
        const user = req.body;
        const id = req.params.id;
        const query = { _id: id };

        const updatedData = {
            $set: {
                ...user
            }
        };
        const result = await myCollection1.updateOne(query, updatedData);
        res.send(result);

    } catch (error) {
        res.status(500).send({ error: 'Update failed' });
    }
});




app.listen(port, () => {
    console.log(`The server is running on port: ${port}`);
});
// module.exports = app;