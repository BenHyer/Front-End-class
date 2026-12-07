What I tested:
Ran the tests for your lobbies
Navigating around
Different server endpoints
 
What worked well:
I like the general design. It's clean and minimal, and I like that it's dark mode by default.
 
I like how you split the lobby events into joinError and playerList, so you either get an error message, or you get the whole updated player list, that's clean.
 
The tests seem super solid. You're testing with an actual websocket client, which is great, and you're generating random name endings so there's no collisions. That's great.
 
Problems/Confusing interations:
I found some bugs, like if you use a bad joinRoom message, the whole server crashes? So if you leave no nickname, it just crashes the whole thing. You can also end up with duplicate displayed users, even if they only joined once. You can double click the join button really fast to re-create the bug, but because it isn't disabled after a click, the user gets displayed twice.
 
As far as confusion went, I wouldn't say it's confusing, but there's no way right now to share a room code, just the hard coded TEST room, and the homepage just says "copycat", with no other info or landing page stuff.
 
Suggestions for improvement:
disable buttons while things are getting processed. It's a little change, but even just replacing the button with some loading indicator, or graying out the button makes a big difference in letting users know what's happening, and it would help keep some of the bugs from happening.
Make a landing page that explains the project and the point/structure of the game. Again, I think that's really small, but letting users know what they're doing (I think) would make a big difference.