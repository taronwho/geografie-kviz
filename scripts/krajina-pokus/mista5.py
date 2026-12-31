from tvori import *
import tvori
a=sc('pob2',[('kareta',.22,.455,.08,'',0),('pelikan',.52,.50,.13,'voda',0),('papuchalk',.755,.338,.085,'',0),('alkoun',.375,.765,.10,'',0),('lochneska',.72,.70,.2,'voda',0),('chobotnice',.60,.86,.10,'voda',0)],.5)
b=sc('sav2',[('pstros',.70,.50,.14,'',1),('varan',.17,.525,.06,'',0),('archaeopteryx',.415,.730,.07,'',0),('triceratops',.58,.87,.16,'',0),('stegosaurus',.62,.375,.10,'',0),('agama',.105,.777,.05,'',0)],.42)
c=sc('pral2',[('tukan',.27,.578,.10,'',0),('ara',.67,.655,.13,'',1),('strasna',.31,.885,.06,'',0),('rohatka',.60,.775,.07,'',0),('naga',.40,.815,.17,'',0),('tinama',.52,.868,.09,'',1)],.5)
o=Image.new('RGB',(2360,1691))
for i,x in enumerate([a,b,c]):o.paste(x,(i*790,0))
o.save('usazeni2.png')
